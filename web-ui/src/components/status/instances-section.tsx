import { clsx } from "clsx";
import { Save, Server } from "lucide-react";
import { memo, useCallback, useEffect, useState } from "react";
import { useInstancesApi } from "../../hooks/use-instances-api";
import { useStatusTranslation } from "../../hooks/use-status-translation";
import type { Locale } from "../../lib/locale";
import type { ManagedInstance, ManagedInstancesResponse } from "../../types";
import { Button } from "../ui/button";
import { STATUS_INSET_CLASS, STATUS_PANEL_CLASS, STATUS_SECTION_TITLE_CLASS } from "./classnames";

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-border/55 bg-background/70 px-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus:border-primary/45 focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-background/45";
const LOG_LEVEL_OPTIONS = [
  { value: 0, label: "FATAL" },
  { value: 1, label: "ERROR" },
  { value: 2, label: "WARN" },
  { value: 3, label: "INFO" },
  { value: 4, label: "DEBUG" },
];

interface InstancesSectionProps {
  locale: Locale;
}

interface InstanceCardProps {
  instance: ManagedInstance;
  locale: Locale;
  onSaved: () => void;
}

function InstanceCardComponent({ instance, locale, onSaved }: InstanceCardProps) {
  const t = useStatusTranslation(locale);
  const { saveInstance } = useInstancesApi();
  const [draft, setDraft] = useState<ManagedInstance>(instance);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dirty) {
      setDraft(instance);
    }
  }, [instance, dirty]);

  const update = (patch: Partial<ManagedInstance>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    setDirty(true);
    setSaved(false);
    setError("");
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      await saveInstance(draft);
      setDirty(false);
      setSaved(true);
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError));
    } finally {
      setSaving(false);
    }
  };

  const numberValue = (value: string) => (value === "" ? 0 : Number(value));
  const statusRunning = instance.running;

  return (
    <div className={clsx(STATUS_INSET_CLASS, "flex flex-col gap-4 p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-base font-semibold text-card-foreground">
            {t("instance")} {instance.slot}
          </h3>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
              statusRunning
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
            )}
          >
            <span className={clsx("h-1.5 w-1.5 rounded-full", statusRunning ? "bg-emerald-500" : "bg-amber-500")} />
            {statusRunning ? t("instanceRunning") : t("instanceStopped")}
          </span>
          {statusRunning && instance.pid > 0 ? (
            <span className="font-mono text-xs text-muted-foreground">PID {instance.pid}</span>
          ) : null}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-border accent-primary"
            checked={draft.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          {t("instanceEnabled")}
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("listenHost")}</span>
          <input
            className={INPUT_CLASS}
            value={draft.listenHost}
            onChange={(event) => update({ listenHost: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("listenPort")}</span>
          <input
            type="number"
            min={1}
            max={65535}
            className={INPUT_CLASS}
            value={draft.listenPort}
            onChange={(event) => update({ listenPort: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("upstreamInterface")}</span>
          <input
            className={INPUT_CLASS}
            placeholder="wan1"
            value={draft.upstreamInterface}
            onChange={(event) => update({ upstreamInterface: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("verbosity")}</span>
          <select
            className={INPUT_CLASS}
            value={draft.verbosity}
            onChange={(event) => update({ verbosity: numberValue(event.target.value) })}
          >
            {LOG_LEVEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm sm:col-span-2 xl:col-span-4">
          <span className="text-muted-foreground">{t("externalM3u")}</span>
          <input
            className={INPUT_CLASS}
            placeholder="http://192.168.1.10/iptv2.m3u"
            value={draft.externalM3u}
            onChange={(event) => update({ externalM3u: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("externalM3uUpdateInterval")}</span>
          <input
            type="number"
            min={0}
            className={INPUT_CLASS}
            value={draft.externalM3uUpdateInterval}
            onChange={(event) => update({ externalM3uUpdateInterval: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("r2hToken")}</span>
          <input
            type="password"
            autoComplete="new-password"
            className={INPUT_CLASS}
            value={draft.r2hToken}
            onChange={(event) => update({ r2hToken: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("maxClients")}</span>
          <input
            type="number"
            min={1}
            className={INPUT_CLASS}
            value={draft.maxclients}
            onChange={(event) => update({ maxclients: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("workersCount")}</span>
          <input
            type="number"
            min={1}
            className={INPUT_CLASS}
            value={draft.workers}
            onChange={(event) => update({ workers: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("bufferPoolMaxSize")}</span>
          <input
            type="number"
            min={1}
            className={INPUT_CLASS}
            value={draft.bufferPoolMaxSize}
            onChange={(event) => update({ bufferPoolMaxSize: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("udpRcvbufSize")}</span>
          <input
            type="number"
            min={65536}
            className={INPUT_CLASS}
            value={draft.udpRcvbufSize}
            onChange={(event) => update({ udpRcvbufSize: numberValue(event.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted-foreground">{t("mcastRejoinInterval")}</span>
          <input
            type="number"
            min={0}
            className={INPUT_CLASS}
            value={draft.mcastRejoinInterval}
            onChange={(event) => update({ mcastRejoinInterval: numberValue(event.target.value) })}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSave}
          disabled={saving}
          className="gap-2 rounded-xl border-primary/20 bg-primary/8 shadow-none transition-[color,background-color,border-color] hover:border-primary/35 hover:bg-primary/14"
        >
          <Save className={clsx("h-4 w-4 shrink-0", saving && "animate-pulse")} />
          {saving ? t("saving") : t("saveApply")}
        </Button>
        {saved ? <span className="text-sm text-emerald-600 dark:text-emerald-400">{t("saved")}</span> : null}
        {error ? <span className="text-sm text-rose-600 dark:text-rose-400">{error}</span> : null}
      </div>
    </div>
  );
}

const InstanceCard = memo(InstanceCardComponent);

function InstancesSectionComponent({ locale }: InstancesSectionProps) {
  const t = useStatusTranslation(locale);
  const { fetchInstances } = useInstancesApi();
  const [data, setData] = useState<ManagedInstancesResponse | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const next = await fetchInstances();
      setData(next);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    }
  }, [fetchInstances]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [load]);

  if (!data?.enabled) {
    return null;
  }

  return (
    <section className={clsx(STATUS_PANEL_CLASS, "flex flex-col gap-4 p-5 sm:p-6")}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 shrink-0 text-primary" />
          <h2 className={STATUS_SECTION_TITLE_CLASS}>{t("instances")}</h2>
        </div>
        <p className="text-sm text-muted-foreground">{t("instancesDescription")}</p>
        <p className="text-xs text-muted-foreground">{t("primaryInstanceInfo")}</p>
        {error ? (
          <p className="text-sm text-rose-600 dark:text-rose-400">
            {t("instanceLoadFailed")}: {error}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4">
        {data.instances.map((instance) => (
          <InstanceCard key={instance.slot} instance={instance} locale={locale} onSaved={() => void load()} />
        ))}
      </div>
    </section>
  );
}

export const InstancesSection = memo(InstancesSectionComponent);
