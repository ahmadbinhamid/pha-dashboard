import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SkeletonText } from "@/components/ui/Skeleton";
import { ChannelAttentionNotice } from "@/components/channels/ChannelAttentionNotice";
import { ChannelDisconnectButton } from "@/components/channels/ChannelDisconnectButton";
import { CHANNEL_CONNECT_PLUGINS } from "@/components/channels/channelConnectRegistry";
import { getChannels } from "@/lib/api/channels";
import { useFinishChannelConnect } from "@/hooks/useFinishChannelConnect";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { CHANNEL_CONNECT_ERROR_TEXT, CHANNEL_CONNECT_FINISH, CHANNEL_STATUS_DISPLAY } from "@/config/channelConnect";
import { comingSoonText, isChannelComingSoon } from "@/lib/marketplace/channelRelease";
import { PLATFORM_LABEL } from "@/config/marketplacePlatforms";
import type { ChannelConnectOptions, ChannelConnectPlugin, ChannelStatusDisplay } from "@/types/channelConnect";
import type { ChannelSummary } from "@/types/channel";
import { InlineNotice } from "@/components/ui/InlineNotice";

interface ChannelConnectCardProps {
  platform: string;
}

const NO_PLUGIN: Partial<ChannelConnectPlugin> = {};

// The page header shows the status; only a warning with a next step repeats.
function statusWarning(channel: ChannelSummary | undefined, plugin: Partial<ChannelConnectPlugin>): ChannelStatusDisplay | null {
  if (!channel || isChannelComingSoon(channel) || !channel.available || channel.connection.status_reason) return null;
  const status = channel.connection.status;
  const display = plugin.statusOverrides?.[status] ?? CHANNEL_STATUS_DISPLAY[status];
  return display.variant === "warn" || display.variant === "danger" ? display : null;
}

// Manifest-driven connect card; platform specifics come from the registry.
export function ChannelConnectCard({ platform }: ChannelConnectCardProps) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [connectOptions, setConnectOptions] = useState<ChannelConnectOptions>({});
  const [completedText, setCompletedText] = useState<string | null>(null);
  const [landed, setLanded] = useState<{ result: string; reason: string | null } | null>(null);
  const plugin = CHANNEL_CONNECT_PLUGINS[platform] ?? NO_PLUGIN;

  const callbackParam = plugin.callbackParam ?? `${platform}_connect`;
  const callbackResult = searchParams.get(callbackParam);
  const callbackReason = searchParams.get("reason");
  const finishing = useFinishChannelConnect(platform, callbackParam, callbackResult);
  const inInlineStep = !!plugin.InlineStep && !!plugin.inlineStepValue && callbackResult === plugin.inlineStepValue;

  const clearCallback = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete(callbackParam);
    next.delete("reason");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, callbackParam]);

  // Params clear so a refresh shows no stale banner; `landed` keeps it up.
  useEffect(() => {
    if (!callbackResult || callbackResult === plugin.inlineStepValue || callbackResult === CHANNEL_CONNECT_FINISH) return;
    setLanded({ result: callbackResult, reason: callbackReason });
    for (const queryKey of [["channels"], ...(plugin.invalidateQueryKeys ?? [])]) {
      void queryClient.invalidateQueries({ queryKey: [...queryKey] });
    }
    clearCallback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callbackResult]);

  const { data: channelsData, isLoading } = useQuery({ queryKey: ["channels"], queryFn: getChannels });
  const channel = channelsData?.data.find((c) => c.key === platform);
  const name = channel?.name ?? PLATFORM_LABEL[platform] ?? platform;
  const status = channel?.connection.status ?? "disconnected";
  const connected = status === "connected";
  const unavailable = channel ? !channel.available : false;
  const lastSynced = connected ? formatRelativeTime(channel?.last_synced_at ?? null) : null;
  const warning = statusWarning(channel, plugin);

  const connectMutation = useMutation({
    mutationFn: () => {
      if (!plugin.getConnectUrl) throw new Error(`${name} can't be connected from here yet.`);
      return plugin.getConnectUrl(connectOptions);
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
  });

  const onInlineStepComplete = (message: string) => {
    setCompletedText(message);
    clearCallback();
  };

  const { ConnectOptions, ConnectedText, InlineStep, Section } = plugin;
  const connectNoun = plugin.connectNoun ?? name;
  const callbackErrorText =
    CHANNEL_CONNECT_ERROR_TEXT[landed?.reason ?? ""] ??
    plugin.callbackErrorText?.(landed?.reason ?? null) ??
    `Failed to connect ${name}${landed?.reason ? ` (${landed.reason})` : ""}. Please try again.`;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Connection"
          description={plugin.description ?? channel?.description}
        />
        <CardContent>
          {isLoading || finishing ? (
            <SkeletonText lines={2} />
          ) : (
            <div className="flex flex-col gap-4">
              {landed?.result === "success" && plugin.callbackSuccessText && (
                <InlineNotice variant="ok">{plugin.callbackSuccessText}</InlineNotice>
              )}
              {landed?.result === "error" && (
                <InlineNotice variant="danger">{callbackErrorText}</InlineNotice>
              )}
              {completedText && (
                <InlineNotice variant="ok">{completedText}</InlineNotice>
              )}

              {warning && <InlineNotice variant={warning.variant === "danger" ? "danger" : "warn"}>{warning.label}</InlineNotice>}
              {channel?.connection.status_reason ? (
                <ChannelAttentionNotice channel={channel} />
              ) : (
                channel?.connection.last_error &&
                !connected && <p className="text-xs font-medium text-danger">{channel.connection.last_error}</p>
              )}

              {isChannelComingSoon(channel) ? (
                <p className="text-sm text-fg/65">{comingSoonText(name)}</p>
              ) : unavailable ? (
                // NOTE: rendered once; above already shows it when status_reason is set.
                !channel?.connection.status_reason && channel && <ChannelAttentionNotice channel={channel} />
              ) : inInlineStep && InlineStep && channel ? (
                <InlineStep channel={channel} onComplete={onInlineStepComplete} />
              ) : (
                <>
                  {connected && ConnectedText ? (
                    <ConnectedText />
                  ) : (
                    <p className="text-sm text-fg/65">
                      {connected
                        ? (plugin.connectedText ?? `This store is connected to ${name} and syncing listings.`)
                        : (plugin.disconnectedText ??
                          `No ${name} account connected yet — listings can be created locally but won't sync to ${name}.`)}
                    </p>
                  )}
                  {lastSynced && <p className="text-xs text-fg/55">Last synced {lastSynced}</p>}
                  {ConnectOptions && <ConnectOptions value={connectOptions} onChange={setConnectOptions} />}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => connectMutation.mutate()} disabled={connectMutation.isPending}>
                      {connectMutation.isPending ? "Redirecting…" : `${connected ? "Reconnect" : "Connect"} ${connectNoun}`}
                    </Button>
                    {/* NOTE: only plugins with a disconnect API (Meta) get the button. */}
                    {plugin.disconnect && status !== "disconnected" && (
                      <ChannelDisconnectButton
                        name={name}
                        disconnect={plugin.disconnect}
                        warning={plugin.disconnectWarning}
                        invalidateQueryKeys={plugin.invalidateQueryKeys}
                      />
                    )}
                  </div>
                  {connectMutation.isError && (
                    <p className="text-xs font-medium text-danger">
                      {(connectMutation.error as Error)?.message || plugin.connectErrorText || `Failed to start ${name} connection`}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      {Section && <Section channel={channel} />}
    </div>
  );
}
