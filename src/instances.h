#ifndef __INSTANCES_H__
#define __INSTANCES_H__

#include "connection.h"
#include <stddef.h>
#include <sys/types.h>

/* Extra instances managed by the primary supervisor: slots 2, 3 and 4. */
#define INSTANCE_MANAGER_FIRST_SLOT 2
#define INSTANCE_MANAGER_MAX_EXTRA 3

/* Initialize managed-instance state in the supervisor. */
int instances_init(void);

/* Reconcile desired config files with managed child processes. Supervisor only. */
void instances_reconcile(void);

/*
 * Handle waitpid() result for a managed child.
 * Returns 1 when the PID belonged to a managed instance, 0 otherwise.
 */
int instances_reap_child(pid_t pid, int wait_status);

/* Request graceful shutdown of all managed children. Supervisor only. */
void instances_stop_all(void);

/* Count managed children still tracked by the supervisor. */
int instances_count_running(void);

/* Force-kill and reap any managed children left after graceful shutdown. */
void instances_kill_all(void);

/* True when the primary was started with --instances-dir. */
int instances_manager_enabled(void);

/* Handle GET/PUT <status>/api/instances[/<slot>] requests. */
void handle_instances_api(connection_t *c, const char *api_name, size_t api_name_len);

#endif /* __INSTANCES_H__ */
