import React, { useEffect, useMemo, useRef } from 'react';
import type { AdNetworkType, MonetizationConfig } from '../types/gios';

interface AdNetworkSlotProps {
  network: AdNetworkType;
  config: MonetizationConfig;
  variant: 'feed' | 'in_video';
  slotKey: string;
}

const loadedAdSenseClients = new Set<string>();

function escapeHtmlAttr(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildSandboxedAdSrcDoc(opts: {
  scriptUrl?: string;
  zoneId?: string;
  snippetHtml?: string;
}): string {
  const safeScriptTag =
    opts.scriptUrl && opts.scriptUrl.startsWith('https://')
      ? `<script async src="${escapeHtmlAttr(opts.scriptUrl)}"${
          opts.zoneId ? ` data-zone="${escapeHtmlAttr(opts.zoneId)}"` : ''
        } data-cfasync="false"></script>`
      : '';
  const bodySnippet = opts.snippetHtml || '';
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;}
      img,ins,iframe,div{max-width:100%!important;box-sizing:border-box;}
    </style>
  </head>
  <body>
    ${bodySnippet}
    ${safeScriptTag}
  </body>
</html>`;
}

export const AdNetworkSlot: React.FC<AdNetworkSlotProps> = ({
  network,
  config,
  variant,
  slotKey,
}) => {
  const pushedRef = useRef(false);

  const hasAdSenseConfig =
    network === 'adsense' &&
    config.adsense.enabled &&
    /^ca-pub-\d{10,20}$/.test(config.adsense.client_id);

  const adSenseSlotId =
    variant === 'feed'
      ? config.adsense.feed_slot_id || config.adsense.in_video_slot_id
      : config.adsense.in_video_slot_id || config.adsense.feed_slot_id;

  // Load Google AdSense library once per publisher client ID
  useEffect(() => {
    if (!hasAdSenseConfig) return;
    const clientId = config.adsense.client_id;
    if (!loadedAdSenseClients.has(clientId)) {
      loadedAdSenseClients.add(clientId);
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.appendChild(script);
    }

    if (!pushedRef.current && adSenseSlotId) {
      pushedRef.current = true;
      try {
        const w = window as unknown as { adsbygoogle?: unknown[] };
        w.adsbygoogle = w.adsbygoogle || [];
        w.adsbygoogle.push({});
      } catch {
        // ignore AdSense push errors before publisher domain verification
      }
    }
  }, [hasAdSenseConfig, config.adsense.client_id, adSenseSlotId, slotKey]);

  const sandboxedSrcDoc = useMemo(() => {
    if (network === 'monetag' && config.monetag.enabled) {
      const effectiveUrl =
        config.monetag.script_url ||
        (config.monetag.zone_id ? `https://alwingulla.com/88/tag.min.js` : '');
      if (!effectiveUrl && !config.monetag.zone_id) return null;
      return buildSandboxedAdSrcDoc({
        scriptUrl: effectiveUrl,
        zoneId: config.monetag.zone_id,
      });
    }

    if (network === 'custom_plugin' && config.custom_plugin.enabled) {
      if (!config.custom_plugin.script_url && !config.custom_plugin.snippet_html) return null;
      return buildSandboxedAdSrcDoc({
        scriptUrl: config.custom_plugin.script_url,
        snippetHtml: config.custom_plugin.snippet_html,
      });
    }

    return null;
  }, [network, config]);

  if (hasAdSenseConfig && adSenseSlotId) {
    return (
      <div
        className={`w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
          variant === 'feed' ? 'min-h-[250px] max-h-[320px]' : 'min-h-[76px] max-h-[110px]'
        }`}
      >
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block', width: '100%', height: variant === 'feed' ? '260px' : '90px' }}
          data-ad-client={config.adsense.client_id}
          data-ad-slot={adSenseSlotId}
          data-ad-format={variant === 'feed' ? 'auto' : 'horizontal'}
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  if (sandboxedSrcDoc) {
    return (
      <div
        className={`w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
          variant === 'feed' ? 'h-[260px]' : 'h-[88px]'
        }`}
      >
        <iframe
          key={`${slotKey}-${network}`}
          title={`GIO.S Ad Slot (${network})`}
          srcDoc={sandboxedSrcDoc}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  return null;
};
