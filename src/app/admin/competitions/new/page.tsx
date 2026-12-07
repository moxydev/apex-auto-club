import { adminCtx } from "@/lib/admin";
import { AdminHeader } from "@/components/admin/ui";
import { CompetitionForm } from "@/components/admin/CompetitionForm";

export default async function NewCompetition() {
  await adminCtx("manager");
  const now = Date.now();
  return (
    <>
      <AdminHeader title="New competition" intro="Save as a draft first. Upload photos after creating it, then set status to live." />
      <CompetitionForm
        v={{
          title: "",
          slug: "",
          make: "",
          model: "",
          year: new Date().getFullYear(),
          bodyStyle: "coupe",
          accent: "#C9A45C",
          description: "",
          specs: [],
          prizeValue: 0,
          cashAlternative: null,
          entryPrice: 2.99,
          maxEntries: 30000,
          maxPerPerson: 150,
          opensAt: new Date(now).toISOString(),
          closesAt: new Date(new Date(now).setFullYear(new Date(now).getFullYear() + 3)).toISOString(),
          status: "draft",
          isFeatured: false,
          isDemo: false,
          question: "",
          answerOptions: [],
          correctIndex: null,
          drawMethodSummary: "",
        }}
      />
    </>
  );
}
