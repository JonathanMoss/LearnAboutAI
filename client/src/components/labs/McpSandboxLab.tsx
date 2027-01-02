import { Check, Plug, ShieldAlert, ShieldCheck, Terminal, X } from 'lucide-react';
import { useState } from 'react';

interface McpServerDef {
  id: string;
  name: string;
  transport: string;
  enabled: boolean;
  tools: Array<{ name: string; mode: 'read-only' | 'write'; desc: string }>;
  resources: string[];
}

const INITIAL_SERVERS: McpServerDef[] = [
  {
    id: 'weather',
    name: 'Weather MCP Server',
    transport: 'Streamable HTTP',
    enabled: true,
    tools: [{ name: 'get_forecast', mode: 'read-only', desc: 'Reads 5-day local forecast' }],
    resources: ['weather://home/current'],
  },
  {
    id: 'calendar',
    name: 'Family Calendar MCP Server',
    transport: 'Local stdio',
    enabled: true,
    tools: [
      { name: 'list_events', mode: 'read-only', desc: 'Lists upcoming family events' },
      { name: 'create_event', mode: 'write', desc: 'Adds a new event (requires Host approval!)' },
    ],
    resources: ['calendar://family/this-week'],
  },
  {
    id: 'files',
    name: 'Home Lab Notes MCP Server',
    transport: 'Local stdio',
    enabled: false,
    tools: [{ name: 'search_notes', mode: 'read-only', desc: 'Searches markdown notes in /notes' }],
    resources: ['file:///notes/packing-list.md'],
  },
];

interface TraceEntry {
  dir: 'Host → Server' | 'Server → Host' | 'Host Gate';
  method: string;
  body: string;
}

export function McpSandboxLab() {
  const [servers, setServers] = useState<McpServerDef[]>(INITIAL_SERVERS);
  const [trace, setTrace] = useState<TraceEntry[]>([]);
  const [awaitingApproval, setAwaitingApproval] = useState(false);
  const [finalOutcome, setFinalOutcome] = useState<string | null>(null);

  const toggleServer = (id: string) => {
    setServers((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
    setTrace([]);
    setAwaitingApproval(false);
    setFinalOutcome(null);
  };

  const runMcpFlow = () => {
    const active = servers.filter((s) => s.enabled);
    const hasCal = active.some((s) => s.id === 'calendar');
    const hasWeather = active.some((s) => s.id === 'weather');

    const logs: TraceEntry[] = [
      {
        dir: 'Host → Server',
        method: 'initialize + tools/list',
        body: `Discovered ${active.reduce((a, s) => a + s.tools.length, 0)} tools across ${active.length} connected MCP server(s).`,
      },
    ];

    if (!hasCal) {
      logs.push({
        dir: 'Host Gate',
        method: 'Capability Missing',
        body: 'Calendar MCP Server is unplugged! The LLM can only answer with text and cannot schedule events until you toggle it ON.',
      });
      setTrace(logs);
      setAwaitingApproval(false);
      setFinalOutcome(
        'Notice how cleanly MCP isolates capabilities: unplugging the Calendar server immediately removes access.'
      );
      return;
    }

    if (hasWeather) {
      logs.push({
        dir: 'Host → Server',
        method: 'tools/call -> get_forecast (read-only)',
        body: '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"get_forecast","arguments":{"day":"Sunday"}}}',
      });
      logs.push({
        dir: 'Server → Host',
        method: 'result (200 OK)',
        body: '{"sunny": true, "high_c": 22, "summary": "Clear skies all afternoon"}',
      });
    }

    logs.push({
      dir: 'Host Gate',
      method: 'Approval Required: create_event (write)',
      body: 'LLM requested create_event({ title: "Family Bike Ride", time: "Sunday 2:00 PM" }). Waiting for your decision!',
    });

    setTrace(logs);
    setAwaitingApproval(true);
    setFinalOutcome(null);
  };

  const handleDecision = (allow: boolean) => {
    setAwaitingApproval(false);
    if (allow) {
      setTrace((prev) => [
        ...prev,
        {
          dir: 'Host → Server',
          method: 'tools/call -> create_event (APPROVED)',
          body: '{"jsonrpc":"2.0","method":"tools/call","params":{"name":"create_event","arguments":{"title":"Family Bike Ride","time":"Sun 14:00"}}}',
        },
        {
          dir: 'Server → Host',
          method: 'result (Created)',
          body: '{"status":"created","eventId":"evt_8492"}',
        },
      ]);
      setFinalOutcome(
        'Approved! The Host forwarded the JSON-RPC call to the Calendar MCP Server and returned confirmation to the LLM.'
      );
    } else {
      setTrace((prev) => [
        ...prev,
        {
          dir: 'Host Gate',
          method: 'DENIED by User',
          body: 'Host returned { "error": "User declined write tool create_event" } to the LLM. Calendar untouched!',
        },
      ]);
      setFinalOutcome(
        'Denied safely! The Host blocked the write call—proving that the LLM never gets direct raw access without Host permission.'
      );
    }
  };

  return (
    <div className="lab-grid">
      <div className="lab-stage">
        <span className="control-label">1. Plug or Unplug MCP Servers ("USB-C Ports")</span>
        <div className="mcp-server-list">
          {servers.map((srv) => (
            <div key={srv.id} className={`mcp-server-card ${srv.enabled ? 'connected' : ''}`}>
              <div className="mcp-server-top">
                <div>
                  <strong>
                    <Plug size={14} className="inline-icon" /> {srv.name}
                  </strong>
                  <span className="muted-tag">{srv.transport}</span>
                </div>
                <label className="checkbox-row compact">
                  <input
                    type="checkbox"
                    checked={srv.enabled}
                    onChange={() => toggleServer(srv.id)}
                  />
                  <span>{srv.enabled ? 'Connected' : 'Unplugged'}</span>
                </label>
              </div>
              <div className="mcp-caps">
                {srv.tools.map((t) => (
                  <span
                    key={t.name}
                    className={`cap-pill ${t.mode === 'write' ? 'write' : 'read'}`}
                  >
                    Tool: {t.name} ({t.mode})
                  </span>
                ))}
                {srv.resources.map((r) => (
                  <span key={r} className="cap-pill resource">
                    Resource: {r}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button type="button" className="btn btn-primary" onClick={runMcpFlow}>
          <Terminal size={15} /> Send Prompt: &quot;Check Sunday weather &amp; schedule a Family
          Bike Ride&quot;
        </button>
      </div>

      <div className="lab-controls">
        <span className="control-label">
          2. Live JSON-RPC Message Trace &amp; Host Security Gate
        </span>
        <div className="trace-console">
          {trace.length === 0 ? (
            <p className="muted">
              Click the button on the left to watch the MCP Host discover tools (
              <code>tools/list</code>), run read-only lookups, and pause for your approval on write
              actions!
            </p>
          ) : (
            trace.map((entry, idx) => (
              <div key={`${entry.method}-${idx}`} className="trace-row">
                <div className="trace-meta">
                  <span className="trace-dir">{entry.dir}</span>
                  <strong>{entry.method}</strong>
                </div>
                <code>{entry.body}</code>
              </div>
            ))
          )}
        </div>

        {awaitingApproval && (
          <div className="permission-gate">
            <div className="gate-header">
              <ShieldAlert size={18} />
              <strong>Host Permission Prompt</strong>
            </div>
            <p>
              Allow <strong>Family Calendar MCP Server</strong> to execute write tool{' '}
              <code>create_event</code> (&quot;Family Bike Ride, Sunday 2:00 PM&quot;)?
            </p>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleDecision(true)}
              >
                <Check size={14} /> Approve Tool Call
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => handleDecision(false)}
              >
                <X size={14} /> Deny
              </button>
            </div>
          </div>
        )}

        {finalOutcome && (
          <div className="lab-insight">
            <ShieldCheck size={16} />
            <p>{finalOutcome}</p>
          </div>
        )}
      </div>
    </div>
  );
}
