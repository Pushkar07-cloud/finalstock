import { LayoutDashboard, PackagePlus, Store, Lightbulb, LogOut, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/context/AuthContext";
import stockxitLogo from "@/assets/stockxit-logo.png";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Add Inventory", url: "/add", icon: PackagePlus },
  { title: "Marketplace", url: "/marketplace", icon: Store },
  { title: "Insights", url: "/insights", icon: Lightbulb },
];

export function AppSidebar() {
  const { logout, userName } = useAuth();

  return (
    <Sidebar className="sidebar-premium">
      <div className="px-6 pt-8 pb-6 flex items-center gap-3">
        <img src={stockxitLogo} alt="StockXit" className="h-8 w-auto object-contain sidebar-logo" />
      </div>

      <SidebarContent className="px-3">
        <SidebarGroup>
          <SidebarGroupLabel className="px-5 text-[10px] uppercase tracking-[0.18em] font-semibold text-sidebar-muted mb-3">
            Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-2">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="nav-pill nav-pill-inactive"
                      activeClassName="nav-pill nav-pill-active"
                    >
                      <item.icon className="h-[18px] w-[18px] stroke-[1.5] opacity-90" />
                      <span className="text-[14px] font-medium tracking-[-0.01em]">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <div className="mx-6 my-4 border-t border-sidebar-border/30" />

      <SidebarFooter className="p-4 mx-5 mb-5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10">
            <User className="h-4 w-4 text-sidebar-accent-foreground stroke-[1.5]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-sidebar-accent-foreground truncate tracking-[-0.01em]">{userName}</p>
            <p className="text-[11px] text-sidebar-muted">Workspace</p>
          </div>
          <button
            onClick={logout}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-sidebar-muted hover:text-sidebar-accent-foreground hover:bg-white/10 transition-all duration-300 hover:scale-[1.04]"
            title="Sign out"
          >
            <LogOut className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
