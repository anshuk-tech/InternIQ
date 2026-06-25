import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/interview")({
  component: InterviewLayout,
});

function InterviewLayout() {
  return <Outlet />;
}