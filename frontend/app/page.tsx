import { PublishForm } from "../components/PublishForm";
import { ProofExplorer } from "../components/ProofExplorer";
import { AttestationPanel } from "../components/AttestationPanel";
import { VerifyTool } from "../components/VerifyTool";
import { AppShell } from "../components/AppShell";
import { EnvironmentGuard } from "../components/EnvironmentGuard";
import { IngestStatusCard } from "../components/IngestStatusCard";
import { IngestDatasetCard } from "../components/IngestDatasetCard";
import { ProgramAutomationCard } from "../components/ProgramAutomationCard";
import { PolicyLedgerCard } from "../components/PolicyLedgerCard";
import { PolicyJourney } from "../components/PolicyJourney";
import { readLedger } from "../lib/server-data";

export default async function HomePage() {
  const ledger = await readLedger();
  return (
    <AppShell>
      <PolicyJourney ledger={ledger} />
      <div className="journey-existing">
        <div>
          <h2 className="journey-existing-heading">Publisher & auditor workspace</h2>
          <p className="journey-existing-description">
            Advanced tools for importing datasets, publishing proofs, attesting,
            verifying, evaluating policy modules, and inspecting the exported ledger.
            These tools keep their original network and wallet behavior.
          </p>
        </div>
        <EnvironmentGuard>
          <div className="page-grid">
            <IngestStatusCard />
            <IngestDatasetCard />
            <PublishForm />
            <ProgramAutomationCard />
            <ProofExplorer />
            <AttestationPanel />
            <VerifyTool />
            <PolicyLedgerCard />
          </div>
        </EnvironmentGuard>
      </div>
    </AppShell>
  );
}
