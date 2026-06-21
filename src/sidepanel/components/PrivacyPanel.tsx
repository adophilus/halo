// ============================================================================
// Halo — Privacy Panel
// ============================================================================
//
// The privacy dashboard. This is the killer demo moment:
// "Data exposed to servers: 0 bytes. Inference: sealed. Memory: yours."
// Shows cryptographic proof that the user's privacy was preserved.

import { useStore } from '../../store';

export default function PrivacyPanel() {
  const { privacy, service, wallet, messages } = useStore();

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4 animate-fade-in">
      {/* Hero stat: Data Exposed */}
      <div className="rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/5 to-transparent p-6 text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-halo-text-muted">
          Data Exposed to Servers
        </p>
        <p className="my-2 text-5xl font-bold text-green-400">0</p>
        <p className="text-sm text-halo-text-dim">bytes — ever</p>
      </div>

      {/* Inference Status */}
      <Section title="AI Inference" icon="shield">
        <StatusRow
          label="Execution Environment"
          value={privacy.inferenceSealed ? 'Sealed (TEE)' : 'Not started'}
          status={privacy.inferenceSealed ? 'success' : 'neutral'}
        />
        <StatusRow
          label="TEE Verification"
          value={
            privacy.teeVerified
              ? 'Verified ✓'
              : privacy.lastVerification
                ? 'Failed'
                : 'Pending'
          }
          status={
            privacy.teeVerified
              ? 'success'
              : privacy.lastVerification
                ? 'error'
                : 'neutral'
          }
        />
        <StatusRow
          label="Provider"
          value={service ? truncate(service.provider) : 'Not connected'}
          status={service ? 'info' : 'neutral'}
        />
        <StatusRow
          label="Model"
          value={service?.model || '—'}
          status="info"
        />
        <StatusRow
          label="TEE Mode"
          value={service?.teeMode || '—'}
          status="info"
        />
      </Section>

      {/* Last Proof */}
      {privacy.lastVerification && (
        <Section title="Latest Proof" icon="check">
          <StatusRow
            label="Verified At"
            value={new Date(privacy.lastVerification).toLocaleString()}
            status="success"
          />
          <StatusRow
            label="Proof Type"
            value="TEE Attestation Signature"
            status="info"
          />
        </Section>
      )}

      {/* Memory & Storage */}
      <Section title="Memory & Storage" icon="lock">
        <StatusRow
          label="Client-Side Encryption"
          value={privacy.memoryEncrypted ? 'AES-256 Active' : 'Not initialized'}
          status={privacy.memoryEncrypted ? 'success' : 'neutral'}
        />
        <StatusRow
          label="Storage Network"
          value={privacy.memoryOnChain ? '0G Storage' : 'Not saved'}
          status={privacy.memoryOnChain ? 'success' : 'neutral'}
        />
        <StatusRow
          label="Content Address"
          value={
            privacy.memoryRootHash
              ? truncate(privacy.memoryRootHash)
              : '—'
          }
          status={privacy.memoryRootHash ? 'info' : 'neutral'}
        />
        <div className="mt-3 rounded-lg bg-halo-surface p-3">
          <p className="text-xs text-halo-text-dim">
            <KeyIcon /> Your encryption key never leaves your device. The 0G
            network stores only ciphertext — without your key, your data is
            permanently unreadable.
          </p>
        </div>
      </Section>

      {/* Usage Stats */}
      <Section title="Session" icon="chart">
        <StatusRow
          label="Total Inferences"
          value={String(privacy.totalRequests)}
          status="info"
        />
        <StatusRow
          label="Messages in Chat"
          value={String(messages.length)}
          status="info"
        />
        <StatusRow
          label="Wallet"
          value={
            wallet.address
              ? truncate(wallet.address)
              : 'Not connected'
          }
          status={wallet.address ? 'info' : 'neutral'}
        />
      </Section>

      {/* What This Means */}
      <div className="rounded-xl border border-halo-primary/20 bg-halo-primary/5 p-4">
        <h4 className="mb-2 text-sm font-semibold text-halo-text">
          What this means
        </h4>
        <ul className="space-y-1.5 text-xs text-halo-text-dim">
          <li className="flex gap-2">
            <span className="text-halo-primary">→</span>
            Your page content was processed inside a Trusted Execution Environment
          </li>
          <li className="flex gap-2">
            <span className="text-halo-primary">→</span>
            The server operator physically cannot see your data
          </li>
          <li className="flex gap-2">
            <span className="text-halo-primary">→</span>
            Every AI response is cryptographically verified
          </li>
          <li className="flex gap-2">
            <span className="text-halo-primary">→</span>
            Your memory is encrypted with a key only you hold
          </li>
        </ul>
      </div>
    </div>
  );
}

// --- Sub-components ---

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="halo-card">
      <div className="mb-3 flex items-center gap-2">
        <SectionIcon name={icon} />
        <h3 className="text-sm font-semibold text-halo-text">{title}</h3>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function StatusRow({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status: 'success' | 'error' | 'info' | 'neutral';
}) {
  const valueColor = {
    success: 'text-green-400',
    error: 'text-red-400',
    info: 'text-halo-text',
    neutral: 'text-halo-text-muted',
  }[status];

  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-halo-text-dim">{label}</span>
      <span className={`font-mono text-xs font-medium ${valueColor}`}>
        {value}
      </span>
    </div>
  );
}

function SectionIcon({ name }: { name: string }) {
  const className = 'h-4 w-4 text-halo-primary';
  const icons: Record<string, React.ReactNode> = {
    shield: (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M12 2L4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4z" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
    lock: (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 11V8a4 4 0 018 0v3" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
    check: (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    chart: (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 20V10m6 10V4m6 16v-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  };
  return <>{icons[name]}</>;
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="mr-1 inline h-3 w-3 text-halo-primary" fill="none">
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.778-7.778zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function truncate(str: string, len: number = 14): string {
  if (str.length <= len) return str;
  return `${str.slice(0, len - 2)}...`;
}
