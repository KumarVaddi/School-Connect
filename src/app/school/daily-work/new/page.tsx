"use client";

import { DailyWorkForm } from "@/components/school/DailyWorkForm";
import { EmptyState, ErrorBanner, LinkButton, LoadingBlock, PageHeader } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import type { Lookups } from "@/lib/types";

export default function NewDailyWorkPage() {
  const lookups = useApi<Lookups>("/api/lookups");
  return (
    <>
      <PageHeader title="Add daily work" description="Homework or classwork for a class. Parents are notified when you publish." back="/school/daily-work" />
      {lookups.error && <ErrorBanner message={lookups.error} onRetry={lookups.reload} />}
      {!lookups.data ? (
        <LoadingBlock />
      ) : !lookups.data.currentYear ? (
        <EmptyState title="Academic year not set up" description="An admin must add the current academic year first." action={<LinkButton href="/school/academics">Set up</LinkButton>} />
      ) : lookups.data.classes.length === 0 ? (
        <EmptyState
          title={lookups.data.role === "teacher" ? "No classes assigned to you" : "No classes yet"}
          description={lookups.data.role === "teacher" ? "Ask your school admin to assign you to a class and section." : "Add classes and sections first."}
        />
      ) : (
        <DailyWorkForm lookups={lookups.data} />
      )}
    </>
  );
}
