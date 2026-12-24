#include "instances.h"
#include "configuration.h"
#include "http.h"
#include "status.h"
#include "utils.h"
#include <ctype.h>
#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/stat.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#define INSTANCE_PATH_MAX 1024
#define INSTANCE_HOST_MAX 128
#define INSTANCE_IFACE_MAX 32
#define INSTANCE_M3U_MAX 513
#define INSTANCE_TOKEN_MAX 129
#define INSTANCE_BODY_FIELD_MAX 2048

typedef struct {
  bool enabled;
  char listen_host[INSTANCE_HOST_MAX];
  int listen_port;
  int verbosity;
  int maxclients;
  int workers;
  int buffer_pool_max_size;
  int udp_rcvbuf_size;
  int mcast_rejoin_interval;
  int external_m3u_update_interval;
  char upstream_interface[INSTANCE_IFACE_MAX];
  char external_m3u[INSTANCE_M3U_MAX];
  char r2h_token[INSTANCE_TOKEN_MAX];
} instance_config_t;

typedef struct {
  dev_t dev;
  ino_t ino;
  off_t size;
  time_t mtime;
} instance_signature_t;

typedef struct {
  pid_t pid;
  int stopping;
  int failed;
  instance_signature_t signature;
  instance_signature_t failed_signature;
  int have_signature;
} managed_instance_t;

static managed_instance_t managed[INSTANCE_MANAGER_MAX_EXTRA];

static int append_text(char *buffer, size_t capacity, size_t *length, const char *format, ...)
    __attribute__((format(printf, 4, 5)));

int instances_manager_enabled(void) {
  return config.instances_dir && config.instances_dir[0] != '\0';
}

static int slot_index(int slot) {
  if (slot < INSTANCE_MANAGER_FIRST_SLOT || slot >= INSTANCE_MANAGER_FIRST_SLOT + INSTANCE_MANAGER_MAX_EXTRA)
    return -1;
  return slot - INSTANCE_MANAGER_FIRST_SLOT;
}

static void instance_path(int slot, int enabled, char *out, size_t out_size) {
  snprintf(out, out_size, "%s/instance%d.conf%s", config.instances_dir, slot, enabled ? "" : ".disabled");
}

static void publish_pid(int idx) {
  if (!status_shared || idx < 0 || idx >= INSTANCE_MANAGER_MAX_EXTRA)
    return;
  atomic_store_explicit(&status_shared->managed_instance_pids[idx], (uint32_t)managed[idx].pid,
                        memory_order_release);
}

static void instance_config_defaults(int slot, instance_config_t *cfg) {
  memset(cfg, 0, sizeof(*cfg));
  snprintf(cfg->listen_host, sizeof(cfg->listen_host), "0.0.0.0");
  cfg->listen_port = 5140 + (slot - 1);
  cfg->verbosity = 1;
  cfg->maxclients = 5;
  cfg->workers = 1;
  cfg->buffer_pool_max_size = 16384;
  cfg->udp_rcvbuf_size = 524288;
  cfg->mcast_rejoin_interval = 0;
  cfg->external_m3u_update_interval = 7200;
}

static char *trim_in_place(char *value) {
  while (*value && isspace((unsigned char)*value))
    value++;
  char *end = value + strlen(value);
  while (end > value && isspace((unsigned char)end[-1]))
    *--end = '\0';
  return value;
}

static int read_instance_file(const char *path, instance_config_t *cfg) {
  FILE *file = fopen(path, "r");
  if (!file)
    return 0;

  char line[2048];
  int in_global = 0;
  int in_bind = 0;
  while (fgets(line, sizeof(line), file)) {
    char *text = trim_in_place(line);
    if (text[0] == '\0' || text[0] == '#' || text[0] == ';')
      continue;
    if (text[0] == '[') {
      in_global = strncasecmp(text, "[global]", 8) == 0;
      in_bind = strncasecmp(text, "[bind]", 6) == 0;
      continue;
    }
    if (in_bind) {
      char host[INSTANCE_HOST_MAX];
      char port[32];
      if (sscanf(text, "%127s %31s", host, port) == 2) {
        int value = atoi(port);
        if (value >= 1 && value <= 65535) {
          snprintf(cfg->listen_host, sizeof(cfg->listen_host), "%s", host);
          cfg->listen_port = value;
        }
      }
      continue;
    }
    if (!in_global)
      continue;
    char *separator = strchr(text, '=');
    if (!separator)
      continue;
    *separator = '\0';
    char *key = trim_in_place(text);
    char *value = trim_in_place(separator + 1);
    if (strcasecmp(key, "verbosity") == 0)
      cfg->verbosity = atoi(value);
    else if (strcasecmp(key, "maxclients") == 0)
      cfg->maxclients = atoi(value);
    else if (strcasecmp(key, "workers") == 0)
      cfg->workers = atoi(value);
    else if (strcasecmp(key, "buffer-pool-max-size") == 0)
      cfg->buffer_pool_max_size = atoi(value);
    else if (strcasecmp(key, "udp-rcvbuf-size") == 0)
      cfg->udp_rcvbuf_size = atoi(value);
    else if (strcasecmp(key, "mcast-rejoin-interval") == 0)
      cfg->mcast_rejoin_interval = atoi(value);
    else if (strcasecmp(key, "external-m3u-update-interval") == 0)
      cfg->external_m3u_update_interval = atoi(value);
    else if (strcasecmp(key, "upstream-interface") == 0)
      snprintf(cfg->upstream_interface, sizeof(cfg->upstream_interface), "%s", value);
    else if (strcasecmp(key, "external-m3u") == 0)
      snprintf(cfg->external_m3u, sizeof(cfg->external_m3u), "%s", value);
    else if (strcasecmp(key, "r2h-token") == 0)
      snprintf(cfg->r2h_token, sizeof(cfg->r2h_token), "%s", value);
  }
  fclose(file);
  return 1;
}

static int load_instance_config(int slot, instance_config_t *cfg) {
  instance_config_defaults(slot, cfg);
  if (!instances_manager_enabled())
    return 0;

  char path[INSTANCE_PATH_MAX];
  instance_path(slot, 1, path, sizeof(path));
  if (read_instance_file(path, cfg)) {
    cfg->enabled = true;
    return 1;
  }
  instance_path(slot, 0, path, sizeof(path));
  if (read_instance_file(path, cfg)) {
    cfg->enabled = false;
    return 1;
  }
  return 0;
}

static int append_text(char *buffer, size_t capacity, size_t *length, const char *format, ...) {
  if (*length >= capacity)
    return -1;
  va_list args;
  va_start(args, format);
  int written = vsnprintf(buffer + *length, capacity - *length, format, args);
  va_end(args);
  if (written < 0 || (size_t)written >= capacity - *length)
    return -1;
  *length += (size_t)written;
  return 0;
}

static int render_instance_config(const instance_config_t *cfg, char *buffer, size_t capacity) {
  size_t length = 0;
  if (append_text(buffer, capacity, &length, "# Managed by rtp2httpd built-in multi-instance page.\n[global]\n"
                                                "verbosity = %d\n"
                                                "maxclients = %d\n"
                                                "workers = %d\n"
                                                "buffer-pool-max-size = %d\n"
                                                "udp-rcvbuf-size = %d\n"
                                                "mcast-rejoin-interval = %d\n"
                                                "external-m3u-update-interval = %d\n",
                  cfg->verbosity, cfg->maxclients, cfg->workers, cfg->buffer_pool_max_size, cfg->udp_rcvbuf_size,
                  cfg->mcast_rejoin_interval, cfg->external_m3u_update_interval) < 0)
    return -1;
  if (cfg->upstream_interface[0] != '\0' &&
      append_text(buffer, capacity, &length, "upstream-interface = %s\n", cfg->upstream_interface) < 0)
    return -1;
  if (cfg->external_m3u[0] != '\0' &&
      append_text(buffer, capacity, &length, "external-m3u = %s\n", cfg->external_m3u) < 0)
    return -1;
  if (cfg->r2h_token[0] != '\0' &&
      append_text(buffer, capacity, &length, "r2h-token = %s\n", cfg->r2h_token) < 0)
    return -1;
  if (append_text(buffer, capacity, &length, "[bind]\n%s %d\n", cfg->listen_host, cfg->listen_port) < 0)
    return -1;
  return (int)length;
}

static int write_file_atomic(const char *path, const char *data, size_t length) {
  char temporary[INSTANCE_PATH_MAX];
  if (snprintf(temporary, sizeof(temporary), "%s.tmp.%ld", path, (long)getpid()) >= (int)sizeof(temporary))
    return -1;

  int fd = open(temporary, O_WRONLY | O_CREAT | O_TRUNC, 0600);
  if (fd < 0)
    return -1;
  size_t offset = 0;
  while (offset < length) {
    ssize_t written = write(fd, data + offset, length - offset);
    if (written < 0 && errno == EINTR)
      continue;
    if (written <= 0) {
      close(fd);
      unlink(temporary);
      return -1;
    }
    offset += (size_t)written;
  }
  if (fsync(fd) < 0 && errno != EINVAL) {
    close(fd);
    unlink(temporary);
    return -1;
  }
  close(fd);
  if (rename(temporary, path) < 0) {
    unlink(temporary);
    return -1;
  }
  return 0;
}

static int save_instance_config(int slot, const instance_config_t *cfg) {
  if (!instances_manager_enabled())
    return -1;
  mkdir(config.instances_dir, 0700);
  char data[8192];
  int length = render_instance_config(cfg, data, sizeof(data));
  if (length < 0)
    return -1;

  char enabled_path[INSTANCE_PATH_MAX];
  char disabled_path[INSTANCE_PATH_MAX];
  instance_path(slot, 1, enabled_path, sizeof(enabled_path));
  instance_path(slot, 0, disabled_path, sizeof(disabled_path));
  if (cfg->enabled) {
    if (write_file_atomic(enabled_path, data, (size_t)length) < 0)
      return -1;
    unlink(disabled_path);
  } else {
    if (write_file_atomic(disabled_path, data, (size_t)length) < 0)
      return -1;
    unlink(enabled_path);
  }
  return 0;
}

int instances_init(void) {
  memset(managed, 0, sizeof(managed));
  for (int i = 0; i < INSTANCE_MANAGER_MAX_EXTRA; i++)
    publish_pid(i);
  if (!instances_manager_enabled())
    return 0;
  if (mkdir(config.instances_dir, 0700) < 0 && errno != EEXIST) {
    logger(LOG_ERROR, "Failed to create instances directory %s: %s", config.instances_dir, strerror(errno));
    return -1;
  }
  logger(LOG_INFO, "Web multi-instance manager enabled (directory: %s)", config.instances_dir);
  return 0;
}

static int signature_from_file(const char *path, instance_signature_t *signature) {
  struct stat st;
  if (stat(path, &st) != 0)
    return 0;
  signature->dev = st.st_dev;
  signature->ino = st.st_ino;
  signature->size = st.st_size;
  signature->mtime = st.st_mtime;
  return 1;
}

static int signatures_equal(const instance_signature_t *a, const instance_signature_t *b) {
  return a->dev == b->dev && a->ino == b->ino && a->size == b->size && a->mtime == b->mtime;
}

static int spawn_instance(int idx, const char *config_path, const instance_signature_t *signature) {
  char executable[INSTANCE_PATH_MAX];
  ssize_t path_len = readlink("/proc/self/exe", executable, sizeof(executable) - 1);
  if (path_len <= 0 || path_len >= (ssize_t)sizeof(executable)) {
    logger(LOG_ERROR, "Failed to resolve rtp2httpd executable for managed instance: %s", strerror(errno));
    return -1;
  }
  executable[path_len] = '\0';

  pid_t pid = fork();
  if (pid < 0) {
    logger(LOG_ERROR, "Failed to fork managed instance: %s", strerror(errno));
    return -1;
  }
  if (pid == 0) {
    /* execv() keeps inherited descriptors and signal masks. Drop supervisor
     * socketpairs and pipes so the child starts as a clean standalone daemon. */
    for (int fd = 3; fd < 1024; fd++)
      close(fd);
    char config_flag[] = "--config";
    char *const args[] = {executable, config_flag, (char *)config_path, NULL};
    execv(executable, args);
    _exit(127);
  }

  managed[idx].pid = pid;
  managed[idx].stopping = 0;
  managed[idx].failed = 0;
  managed[idx].signature = *signature;
  managed[idx].have_signature = 1;
  publish_pid(idx);
  logger(LOG_INFO, "Started managed instance %d (pid %d, config %s)", idx + INSTANCE_MANAGER_FIRST_SLOT, (int)pid,
         config_path);
  return 0;
}

void instances_reconcile(void) {
  if (!instances_manager_enabled())
    return;

  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    int slot = INSTANCE_MANAGER_FIRST_SLOT + idx;
    char path[INSTANCE_PATH_MAX];
    instance_path(slot, 1, path, sizeof(path));
    instance_signature_t signature;
    int exists = signature_from_file(path, &signature);

    if (!exists) {
      managed[idx].failed = 0;
      managed[idx].have_signature = 0;
      if (managed[idx].pid > 0 && !managed[idx].stopping) {
        logger(LOG_INFO, "Stopping managed instance %d (pid %d): disabled", slot, (int)managed[idx].pid);
        kill(managed[idx].pid, SIGTERM);
        managed[idx].stopping = 1;
      }
      continue;
    }

    if (managed[idx].pid > 0) {
      if (!managed[idx].stopping && managed[idx].have_signature &&
          !signatures_equal(&managed[idx].signature, &signature)) {
        logger(LOG_INFO, "Restarting managed instance %d (pid %d): configuration changed", slot,
               (int)managed[idx].pid);
        kill(managed[idx].pid, SIGTERM);
        managed[idx].stopping = 1;
      }
      continue;
    }
    if (managed[idx].stopping)
      continue;
    if (managed[idx].failed && managed[idx].have_signature &&
        signatures_equal(&managed[idx].signature, &signature))
      continue;

    if (spawn_instance(idx, path, &signature) < 0) {
      managed[idx].failed = 1;
      managed[idx].signature = signature;
      managed[idx].have_signature = 1;
    }
  }
}

int instances_reap_child(pid_t pid, int wait_status) {
  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    if (managed[idx].pid != pid)
      continue;
    int slot = INSTANCE_MANAGER_FIRST_SLOT + idx;
    if (WIFEXITED(wait_status))
      logger(LOG_WARN, "Managed instance %d (pid %d) exited with status %d", slot, (int)pid, WEXITSTATUS(wait_status));
    else if (WIFSIGNALED(wait_status))
      logger(LOG_WARN, "Managed instance %d (pid %d) killed by signal %d", slot, (int)pid, WTERMSIG(wait_status));
    managed[idx].pid = 0;
    publish_pid(idx);
    if (managed[idx].stopping) {
      managed[idx].stopping = 0;
      managed[idx].failed = 0;
    } else {
      managed[idx].failed = 1;
    }
    return 1;
  }
  return 0;
}

void instances_stop_all(void) {
  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    if (managed[idx].pid > 0 && !managed[idx].stopping) {
      kill(managed[idx].pid, SIGTERM);
      managed[idx].stopping = 1;
    }
  }
}

int instances_count_running(void) {
  int count = 0;
  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    if (managed[idx].pid > 0)
      count++;
  }
  return count;
}

void instances_kill_all(void) {
  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    if (managed[idx].pid > 0) {
      pid_t pid = managed[idx].pid;
      kill(pid, SIGKILL);
      waitpid(pid, NULL, 0);
      managed[idx].pid = 0;
      managed[idx].stopping = 0;
      publish_pid(idx);
    }
  }
}

static void send_json(connection_t *c, http_status_t status, const char *json) {
  send_http_headers(c, status, "application/json", NULL);
  connection_queue_output_and_flush(c, (const uint8_t *)json, strlen(json));
}

static void send_json_error(connection_t *c, http_status_t status, const char *message) {
  char escaped[512];
  char response[768];
  json_escape_string_to_buffer(message, escaped, sizeof(escaped));
  snprintf(response, sizeof(response), "{\"success\":false,\"error\":\"%s\"}", escaped);
  send_json(c, status, response);
}

static int parse_integer(const char *text, int minimum, int maximum, int *value) {
  if (!text || text[0] == '\0')
    return 0;
  char *end = NULL;
  errno = 0;
  long parsed = strtol(text, &end, 10);
  if (errno != 0 || !end || *end != '\0' || parsed < minimum || parsed > maximum)
    return 0;
  *value = (int)parsed;
  return 1;
}

static int valid_instance_text(const char *value, size_t max_length, int allow_whitespace) {
  size_t length = strlen(value);
  if (length == 0 || length > max_length)
    return 0;
  if (isspace((unsigned char)value[0]) || isspace((unsigned char)value[length - 1]))
    return 0;
  for (size_t i = 0; i < length; i++) {
    unsigned char ch = (unsigned char)value[i];
    if (ch < 0x20 || ch == 0x7f)
      return 0;
    if (!allow_whitespace && isspace(ch))
      return 0;
  }
  return 1;
}

static int read_text_param(const char *body, const char *name, char *output, size_t output_size, int *present) {
  *present = 0;
  if (http_parse_query_param(body, name, output, output_size) != 0)
    return 1;
  *present = 1;
  return 0;
}

static int apply_instance_params(const char *body, instance_config_t *cfg, char *error, size_t error_size) {
  char buffer[INSTANCE_BODY_FIELD_MAX];
  int present = 0;

  read_text_param(body, "listen_host", buffer, sizeof(buffer), &present);
  if (present) {
    if (!valid_instance_text(buffer, INSTANCE_HOST_MAX - 1, 0)) {
      snprintf(error, error_size, "Invalid listen_host");
      return -1;
    }
    snprintf(cfg->listen_host, sizeof(cfg->listen_host), "%s", buffer);
  }
  read_text_param(body, "listen_port", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 1, 65535, &cfg->listen_port)) {
    snprintf(error, error_size, "listen_port must be 1-65535");
    return -1;
  }
  read_text_param(body, "enabled", buffer, sizeof(buffer), &present);
  if (present) {
    if (strcmp(buffer, "1") == 0 || strcasecmp(buffer, "true") == 0)
      cfg->enabled = true;
    else if (strcmp(buffer, "0") == 0 || strcasecmp(buffer, "false") == 0)
      cfg->enabled = false;
    else {
      snprintf(error, error_size, "enabled must be 0 or 1");
      return -1;
    }
  }
  read_text_param(body, "verbosity", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, LOG_FATAL, LOG_DEBUG, &cfg->verbosity)) {
    snprintf(error, error_size, "verbosity must be 0-4");
    return -1;
  }
  read_text_param(body, "maxclients", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 1, CONFIG_MAX_CLIENTS, &cfg->maxclients)) {
    snprintf(error, error_size, "maxclients must be 1-%d", CONFIG_MAX_CLIENTS);
    return -1;
  }
  read_text_param(body, "workers", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 1, CONFIG_MAX_WORKERS, &cfg->workers)) {
    snprintf(error, error_size, "workers must be 1-%d", CONFIG_MAX_WORKERS);
    return -1;
  }
  read_text_param(body, "buffer_pool_max_size", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 1, 1048576, &cfg->buffer_pool_max_size)) {
    snprintf(error, error_size, "buffer_pool_max_size must be 1-1048576");
    return -1;
  }
  read_text_param(body, "udp_rcvbuf_size", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 65536, 16777216, &cfg->udp_rcvbuf_size)) {
    snprintf(error, error_size, "udp_rcvbuf_size must be 65536-16777216");
    return -1;
  }
  read_text_param(body, "mcast_rejoin_interval", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 0, 86400, &cfg->mcast_rejoin_interval)) {
    snprintf(error, error_size, "mcast_rejoin_interval must be 0-86400");
    return -1;
  }
  read_text_param(body, "external_m3u_update_interval", buffer, sizeof(buffer), &present);
  if (present && !parse_integer(buffer, 0, 31536000, &cfg->external_m3u_update_interval)) {
    snprintf(error, error_size, "external_m3u_update_interval must be 0-31536000");
    return -1;
  }

  read_text_param(body, "upstream_interface", buffer, sizeof(buffer), &present);
  if (present) {
    if (buffer[0] != '\0' && !valid_instance_text(buffer, INSTANCE_IFACE_MAX - 1, 0)) {
      snprintf(error, error_size, "Invalid upstream_interface");
      return -1;
    }
    snprintf(cfg->upstream_interface, sizeof(cfg->upstream_interface), "%s", buffer);
  }
  read_text_param(body, "external_m3u", buffer, sizeof(buffer), &present);
  if (present) {
    if (buffer[0] != '\0' && !valid_instance_text(buffer, INSTANCE_M3U_MAX - 1, 1)) {
      snprintf(error, error_size, "Invalid external_m3u");
      return -1;
    }
    snprintf(cfg->external_m3u, sizeof(cfg->external_m3u), "%s", buffer);
  }
  read_text_param(body, "r2h_token", buffer, sizeof(buffer), &present);
  if (present) {
    if (buffer[0] != '\0' && !valid_instance_text(buffer, INSTANCE_TOKEN_MAX - 1, 1)) {
      snprintf(error, error_size, "Invalid r2h_token");
      return -1;
    }
    snprintf(cfg->r2h_token, sizeof(cfg->r2h_token), "%s", buffer);
  }
  return 0;
}

static int build_instances_json(char *response, size_t response_size) {
  size_t length = 0;
  if (append_text(response, response_size, &length, "{\"success\":true,\"enabled\":%s,\"instances\":[",
                  instances_manager_enabled() ? "true" : "false") < 0)
    return -1;
  if (!instances_manager_enabled()) {
    if (append_text(response, response_size, &length, "]}") < 0)
      return -1;
    return (int)length;
  }

  for (int idx = 0; idx < INSTANCE_MANAGER_MAX_EXTRA; idx++) {
    int slot = INSTANCE_MANAGER_FIRST_SLOT + idx;
    instance_config_t cfg;
    load_instance_config(slot, &cfg);
    uint32_t pid = status_shared ? atomic_load_explicit(&status_shared->managed_instance_pids[idx],
                                                        memory_order_acquire)
                                 : 0;
    char host[INSTANCE_HOST_MAX * 2];
    char iface[INSTANCE_IFACE_MAX * 2];
    char m3u[INSTANCE_M3U_MAX * 2];
    char token[INSTANCE_TOKEN_MAX * 2];
    json_escape_string_to_buffer(cfg.listen_host, host, sizeof(host));
    json_escape_string_to_buffer(cfg.upstream_interface, iface, sizeof(iface));
    json_escape_string_to_buffer(cfg.external_m3u, m3u, sizeof(m3u));
    json_escape_string_to_buffer(cfg.r2h_token, token, sizeof(token));
    if (append_text(response, response_size, &length,
                    "%s{\"slot\":%d,\"enabled\":%s,\"running\":%s,\"pid\":%u,\"listenHost\":\"%s\","
                    "\"listenPort\":%d,\"upstreamInterface\":\"%s\",\"externalM3u\":\"%s\","
                    "\"externalM3uUpdateInterval\":%d,\"r2hToken\":\"%s\",\"verbosity\":%d,"
                    "\"maxclients\":%d,\"workers\":%d,\"bufferPoolMaxSize\":%d,\"udpRcvbufSize\":%d,"
                    "\"mcastRejoinInterval\":%d}",
                    idx == 0 ? "" : ",", slot, cfg.enabled ? "true" : "false", pid > 0 ? "true" : "false", pid, host,
                    cfg.listen_port, iface, m3u, cfg.external_m3u_update_interval, token, cfg.verbosity, cfg.maxclients,
                    cfg.workers, cfg.buffer_pool_max_size, cfg.udp_rcvbuf_size, cfg.mcast_rejoin_interval) < 0)
      return -1;
  }
  if (append_text(response, response_size, &length, "]}") < 0)
    return -1;
  return (int)length;
}

void handle_instances_api(connection_t *c, const char *api_name, size_t api_name_len) {
  if (!c || !c->http_req || !api_name)
    return;

  char response[16384];
  char error[256];

  if (api_name_len == strlen("instances") && strncmp(api_name, "instances", api_name_len) == 0) {
    if (strcasecmp(c->http_req->method, "GET") != 0) {
      send_json_error(c, STATUS_400, "Method not allowed. Use GET");
      return;
    }
    if (build_instances_json(response, sizeof(response)) < 0) {
      send_json_error(c, STATUS_500, "Failed to build instances response");
      return;
    }
    send_json(c, STATUS_200, response);
    return;
  }

  const char *prefix = "instances/";
  size_t prefix_len = strlen(prefix);
  if (api_name_len != prefix_len + 1 || strncmp(api_name, prefix, prefix_len) != 0) {
    http_send_404(c);
    return;
  }
  int slot = api_name[prefix_len] - '0';
  int idx = slot_index(slot);
  if (idx < 0) {
    send_json_error(c, STATUS_400, "Instance slot must be 2, 3 or 4");
    return;
  }
  if (strcasecmp(c->http_req->method, "PUT") != 0) {
    send_json_error(c, STATUS_400, "Method not allowed. Use PUT");
    return;
  }
  if (!instances_manager_enabled()) {
    send_json_error(c, STATUS_503, "Multi-instance manager is not enabled");
    return;
  }
  if (!c->http_req->body || c->http_req->body_len == 0) {
    send_json_error(c, STATUS_400, "Missing request body");
    return;
  }

  instance_config_t cfg;
  load_instance_config(slot, &cfg);
  if (apply_instance_params(c->http_req->body, &cfg, error, sizeof(error)) < 0) {
    send_json_error(c, STATUS_400, error);
    return;
  }
  if (save_instance_config(slot, &cfg) < 0) {
    send_json_error(c, STATUS_500, "Failed to save instance configuration");
    return;
  }

  if (kill(getppid(), SIGUSR2) < 0) {
    send_json_error(c, STATUS_500, "Configuration saved, but failed to notify supervisor");
    return;
  }
  logger(LOG_INFO, "Saved managed instance %d configuration (enabled=%d)", slot, cfg.enabled ? 1 : 0);
  snprintf(response, sizeof(response),
           "{\"success\":true,\"message\":\"Instance %d saved\",\"slot\":%d,\"enabled\":%s}", slot, slot,
           cfg.enabled ? "true" : "false");
  send_json(c, STATUS_200, response);
}
