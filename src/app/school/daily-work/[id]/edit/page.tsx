"use client";

import { use } from "react";
import { DailyWorkForm } from "@/components/school/DailyWorkForm";
import { Alert, ErrorBanner, LoadingBlock, PageHeader } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import type { DailyWork, Lookups } from "@/lib/types";

export default function EditDailyWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const lookups = useApi<Lookups>("/api/lookups");
  const work = useApi<DailyWork>(`/api/daily-work/${id}`);
  const err = lookups.error ?? work.error;

  return (
    <>
      <PageHeader title="Edit draft" back={`/school/daily-work/${id}`} />
      {err && <ErrorBanner message={err} />}
      {!lookups.data || !work.data ? (
        !err && <LoadingBlock />
      ) : !work.data.canEdit ? (
        <Alert tone="amber">This work has been published or was created by someone else, so it can&apos;t be edited.</Alert>
      ) : (
        <DailyWorkForm lookups={lookups.data} initial={work.data} />
      )}
    </>
  );
}
