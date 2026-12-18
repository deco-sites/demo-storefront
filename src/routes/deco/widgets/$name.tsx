import { WidgetHost } from "@decocms/blocks/widget";
import { studioOrigins } from "@decocms/tanstack";
import { createFileRoute } from "@tanstack/react-router";
import { widgets } from "~/widgets";

// A site widget's page, framed by the deco Editor. The worker lets GET /deco/widgets/<name>
// through to the app (no-store, noindex) and keeps every other /deco/ path a 404.
export const Route = createFileRoute("/deco/widgets/$name")({
  // Read on the server, so DECO_STUDIO_ORIGIN reaches the browser with the page.
  loader: () => ({ trustedOrigins: studioOrigins() }),
  component: WidgetPage,
});

function WidgetPage() {
  const { name } = Route.useParams();
  const { trustedOrigins } = Route.useLoaderData();
  return (
    <>
      {/* The editor frames this page inside its own form: no site background, no page margin. */}
      <style>{"html,body{background:transparent!important;margin:0}"}</style>
      <WidgetHost name={name} widgets={widgets} trustedOrigins={trustedOrigins} />
    </>
  );
}
