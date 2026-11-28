import { NotificationCenter } from "./NotificationCenter";
import type { User } from "@supabase/supabase-js";
import { lazy } from "react";
import { CustomerWorkspaceLayout } from "@/components/workspace/CustomerWorkspaceLayout";
import { customerRoutes } from "@/workspace/navigation";
import { idPattern, staffPaths, ticketDetailPattern, ticketPath } from "@/resources/model";
import { TicketConversation } from "./resources/TicketConversation";
import { CustomerAddresses } from "./CustomerAddresses";
import { ProfileSettings, SecuritySettings, SettingsHome } from "./CustomerSettings";
import {
  CustomerMessages,
  CustomerOrders,
  CustomerProjects,
  CustomerRequests,
  CustomerSupport,
  Overview,
} from "./CustomerWork";

const ResourceStaffWorkspace = lazy(() =>
  import("./resources/ResourceStaffWorkspace").then((module) => ({
    default: module.ResourceStaffWorkspace,
  })),
);

const pages: Record<string, (user: User) => React.ReactNode> = {
  "/dashboard": (u) => <Overview owner={u.id} />,
  "/dashboard/orders": (u) => (
    <CustomerOrders owner={u.id} id={new URLSearchParams(window.location.search).get("order")} />
  ),
  "/dashboard/projects": (u) => <CustomerProjects owner={u.id} />,
  "/dashboard/custom-requests": (u) => <CustomerRequests owner={u.id} />,
  "/dashboard/notifications": (u) => <NotificationCenter owner={u.id} key={u.id} />,
  "/dashboard/messages": (u) => <CustomerMessages owner={u.id} />,
  "/dashboard/support": (u) => <CustomerSupport owner={u.id} />,
  "/account": (u) => <SettingsHome user={u} />,
  "/account/profile": (u) => <ProfileSettings user={u} section="profile" />,
  "/account/academic": (u) => <ProfileSettings user={u} section="academic" />,
  "/account/preferences": (u) => <ProfileSettings user={u} section="preferences" />,
  "/account/security": (u) => <SecuritySettings user={u} />,
  "/account/addresses": (u) => <CustomerAddresses owner={u.id} />,
};
export function AccountPage({ path }: { path: string }) {
  const ticketId = ticketDetailPattern.exec(path)?.[1];
  if (path === ticketPath || ticketId || staffPaths.includes(path)) {
    const editorial = path === "/admin/resources";
    const staff = staffPaths.includes(path);
    return (
      <CustomerWorkspaceLayout
        path={path}
        title={
          staff
            ? editorial
              ? "Resource management"
              : "Support workspace"
            : ticketId
              ? "Support ticket"
              : "My support tickets"
        }
        description={
          staff
            ? "Manage published resources and customer support."
            : "Open a request, track its status, and keep your replies and files together."
        }
      >
        {(user) =>
          staff ? (
            <ResourceStaffWorkspace owner={user.id} editorial={editorial} />
          ) : ticketId ? (
            idPattern.test(ticketId) ? (
              <TicketConversation key={ticketId} id={ticketId} />
            ) : (
              <p>Ticket unavailable.</p>
            )
          ) : (
            <CustomerSupport owner={user.id} ticketHistory />
          )
        }
      </CustomerWorkspaceLayout>
    );
  }
  const route = customerRoutes.find((item) => item.href === path);
  if (!route) return null;
  const orderDetail =
    path === "/dashboard/orders" && new URLSearchParams(window.location.search).has("order");
  return (
    <CustomerWorkspaceLayout
      path={path}
      title={orderDetail ? "Order details" : route.label}
      description={route.description}
    >
      {pages[path]}
    </CustomerWorkspaceLayout>
  );
}
