import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  BarChart2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  KeyRound,
  LayoutDashboard,
  Mail,
  MessageSquare,
  PanelLeft,
  PanelLeftClose,
  Phone,
  Shield,
  Tag,
  TrendingUp,
  Upload,
  Users,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "../context/authContext";
import wewinLogo from "../assets/64d0f36e2874dfb77920063d_logo_d-(1).png";
import { APP_HEADER_HEIGHT, APP_LAYOUT_DIVIDER_COLOR } from "../layout/appLayout.constants";

type NavItem = {
  key: string;
  label: string;
  icon: React.ReactNode;
  to?: string;
  children?: NavItem[];
};

const SIDEBAR_EXPANDED_WIDTH = 236;
const SIDEBAR_COLLAPSED_WIDTH = 80;
const SIDEBAR_ITEM_PADDING_CLASS = "px-[10px] py-[10px]";
const SIDEBAR_ICON_CONTAINER_CLASS = "h-9 w-9";

const findAncestorKeys = (items: NavItem[], pathname: string, parents: string[] = []): string[] | null => {
  for (const item of items) {
    if (item.to === pathname) {
      return parents;
    }

    if (item.children) {
      const result = findAncestorKeys(item.children, pathname, [...parents, item.key]);
      if (result) {
        return result;
      }
    }
  }

  return null;
};

const resolveActiveTopLevelKey = (pathname: string): string | null => {
  if (pathname === "/dashboard") return "dashboard";
  if (
    pathname === "/call/dashboard" ||
    pathname === "/calls" ||
    pathname === "/upload" ||
    pathname.startsWith("/reports/")
  ) {
    return "calls";
  }
  if (pathname.startsWith("/chat/")) return "chats";
  if (pathname.startsWith("/email/")) return "email";
  if (pathname === "/users" || pathname === "/api-access") return "workspace";
  if (pathname === "/audit-log" || pathname.startsWith("/classifications")) return "settings";
  return null;
};

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { theme } = useTheme();
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { user } = useAuth();
  const roles = Array.isArray(user?.role) ? user.role : user?.role ? [user.role] : [];
  const canManageWorkspace = roles.some((r) => ["owner", "tenant_admin", "admin"].includes((r || "").toLowerCase()));
  const canManageClassifications = roles.some((r) => ["owner", "tenant_admin", "admin"].includes((r || "").toLowerCase()));
  const canUpload = roles.some((r) => ["owner", "tenant_admin", "admin", "user"].includes((r || "").toLowerCase()));
  const canAudit = roles.some((r) => ["owner", "tenant_admin", "admin", "auditor"].includes((r || "").toLowerCase()));
  const activeTopLevelKey = React.useMemo(() => resolveActiveTopLevelKey(location.pathname), [location.pathname]);

  const navigation = React.useMemo<NavItem[]>(() => {
    const items: NavItem[] = [
      {
        key: "dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard className="w-5 h-5" />,
        to: "/dashboard",
      },
      {
        key: "calls",
        label: "Calls",
        icon: <Phone className="w-5 h-5" />,
        children: [
          {
            key: "calls-overview",
            label: "Overview",
            icon: <LayoutDashboard className="w-4 h-4" />,
            to: "/call/dashboard",
          },
          {
            key: "calls-details",
            label: "Call Details",
            icon: <Phone className="w-4 h-4" />,
            to: "/calls",
          },
          {
            key: "calls-upload",
            label: "Upload Audio",
            icon: <Upload className="w-4 h-4" />,
            to: "/upload",
          },
          {
            key: "calls-reports",
            label: "Reports",
            icon: <FileText className="w-4 h-4" />,
            children: [
              {
                key: "calls-reports-total",
                label: "Total Calls Audited",
                icon: <FileText className="w-4 h-4" />,
                to: "/reports/total-calls",
              },
              {
                key: "calls-reports-compliance",
                label: "Compliance",
                icon: <Shield className="w-4 h-4" />,
                to: "/reports/compliance",
              },
              {
                key: "calls-reports-agent-performance",
                label: "Agent Performance",
                icon: <TrendingUp className="w-4 h-4" />,
                to: "/reports/agent-performance",
              },
              {
                key: "calls-reports-anomalies",
                label: "Anomaly Alerts",
                icon: <AlertTriangle className="w-4 h-4" />,
                to: "/reports/anomalies",
              },
            ],
          },
        ],
      },
      {
        key: "chats",
        label: "Chats",
        icon: <MessageSquare className="w-5 h-5" />,
        children: [
          {
            key: "chats-overview",
            label: "Overview",
            icon: <LayoutDashboard className="w-4 h-4" />,
            to: "/chat/dashboard",
          },
          {
            key: "chats-details",
            label: "Chat Details",
            icon: <FileText className="w-4 h-4" />,
            to: "/chat/details",
          },
          {
            key: "chats-upload",
            label: "Submit Chats",
            icon: <Upload className="w-4 h-4" />,
            to: "/chat/upload",
          },
          {
            key: "chats-analytics",
            label: "Analytics",
            icon: <BarChart2 className="w-4 h-4" />,
            to: "/chat/analytics",
          },
          {
            key: "chats-reports",
            label: "Reports",
            icon: <FileText className="w-4 h-4" />,
            children: [
              {
                key: "chats-reports-total",
                label: "Chat Total Report",
                icon: <FileText className="w-4 h-4" />,
                to: "/chat/reports/total",
              },
              {
                key: "chats-reports-compliance",
                label: "Compliance",
                icon: <Shield className="w-4 h-4" />,
                to: "/chat/reports/compliance",
              },
              {
                key: "chats-reports-agent-performance",
                label: "Agent Performance",
                icon: <TrendingUp className="w-4 h-4" />,
                to: "/chat/reports/agent-performance",
              },
              {
                key: "chats-reports-anomalies",
                label: "Anomalies",
                icon: <AlertTriangle className="w-4 h-4" />,
                to: "/chat/reports/anomalies",
              },
            ],
          },
        ],
      },
      {
        key: "email",
        label: "Email",
        icon: <Mail className="w-5 h-5" />,
        children: [
          {
            key: "email-overview",
            label: "Overview",
            icon: <LayoutDashboard className="w-4 h-4" />,
            to: "/email/dashboard",
          },
          {
            key: "email-details",
            label: "Email Details",
            icon: <FileText className="w-4 h-4" />,
            to: "/email/details",
          },
          {
            key: "email-upload",
            label: "Submit Emails",
            icon: <Upload className="w-4 h-4" />,
            to: "/email/upload",
          },
          {
            key: "email-analytics",
            label: "Analytics",
            icon: <BarChart2 className="w-4 h-4" />,
            to: "/email/analytics",
          },
          {
            key: "email-reports",
            label: "Reports",
            icon: <FileText className="w-4 h-4" />,
            children: [
              {
                key: "email-reports-total",
                label: "Email Total Report",
                icon: <FileText className="w-4 h-4" />,
                to: "/email/reports/total",
              },
              {
                key: "email-reports-compliance",
                label: "Compliance",
                icon: <Shield className="w-4 h-4" />,
                to: "/email/reports/compliance",
              },
              {
                key: "email-reports-agent-performance",
                label: "Agent Performance",
                icon: <TrendingUp className="w-4 h-4" />,
                to: "/email/reports/agent-performance",
              },
              {
                key: "email-reports-anomalies",
                label: "Anomalies",
                icon: <AlertTriangle className="w-4 h-4" />,
                to: "/email/reports/anomalies",
              },
            ],
          },
        ],
      },
      {
        key: "workspace",
        label: "Workspace",
        icon: <Users className="w-5 h-5" />,
        children: [
          {
            key: "workspace-users",
            label: "Users",
            icon: <Users className="w-4 h-4" />,
            to: "/users",
          },
          {
            key: "workspace-api-keys",
            label: "API Keys",
            icon: <KeyRound className="w-4 h-4" />,
            to: "/api-access",
          },
        ],
      },
    ];

    if (canManageClassifications) {
      items.push({
        key: "settings",
        label: "Settings",
        icon: <Tag className="w-5 h-5" />,
        children: [
          {
            key: "settings-quality-flags",
            label: "Quality Flags",
            icon: <Tag className="w-4 h-4" />,
            to: "/classifications",
          },
          {
            key: "settings-keyword-rules",
            label: "Keyword Rules",
            icon: <Tag className="w-4 h-4" />,
            to: "/classifications/keywords",
          },
          {
            key: "settings-audit-log",
            label: "Audit Log",
            icon: <ClipboardList className="w-4 h-4" />,
            to: "/audit-log",
          },
        ],
      });
    }

    const prune = (nodes: NavItem[]): NavItem[] =>
      nodes
        .filter((n) => {
          if (!canManageWorkspace && n.key === 'workspace') return false;
          if (!canManageClassifications && n.key === 'settings') return false;
          if (!canUpload && ['calls-upload', 'chats-upload', 'email-upload'].includes(n.key)) return false;
          if (!canAudit && n.key === 'settings-audit-log') return false;
          return true;
        })
        .map((n) => ({ ...n, children: n.children ? prune(n.children) : undefined }));

    return prune(items);
  }, [canManageClassifications, canManageWorkspace, canUpload, canAudit]);

  const [expandedTopLevel, setExpandedTopLevel] = React.useState<string | null>(null);
  const [expandedNested, setExpandedNested] = React.useState<Record<string, boolean>>({});
  const primaryNavigation = React.useMemo(
    () => navigation.filter((item) => ["dashboard", "calls", "chats", "email"].includes(item.key)),
    [navigation]
  );
  const secondaryNavigation = React.useMemo(
    () => navigation.filter((item) => ["workspace", "settings"].includes(item.key)),
    [navigation]
  );

  React.useEffect(() => {
    const ancestorKeys = findAncestorKeys(navigation, location.pathname) ?? [];
    const activeTopLevel = navigation.find((item) => ancestorKeys.includes(item.key))?.key ?? null;

    if (activeTopLevel) {
      setExpandedTopLevel(activeTopLevel);
    }

    if (ancestorKeys.length > 0) {
      setExpandedNested((prev) => {
        const next = { ...prev };
        ancestorKeys.forEach((key) => {
          if (!navigation.some((item) => item.key === key)) {
            next[key] = true;
          }
        });
        return next;
      });
    }
  }, [location.pathname, navigation]);

  const baseItemClass =
    theme === "dark"
      ? "text-dark-400 hover:text-white hover:bg-white/10"
      : "text-dark-500 hover:text-dark-900 hover:bg-black/[0.06]";

  const activeItemClass = theme === "dark" ? "sidebar-active text-white" : "sidebar-active text-dark-900";

  const renderNavItem = (item: NavItem, depth = 0): React.ReactNode => {
    const hasChildren = Boolean(item.children?.length);
    const isTopLevel = depth === 0;
    const isActive = isTopLevel && activeTopLevelKey === item.key;
    const isExpanded = isTopLevel ? expandedTopLevel === item.key : Boolean(expandedNested[item.key]);
    const isCurrentRoute = item.to === location.pathname;
    const iconDefaultClass =
      theme === "dark"
        ? "bg-dark-800/50 text-dark-400 group-hover:bg-dark-700/60 group-hover:text-white"
        : "bg-dark-100 text-dark-500 group-hover:bg-dark-200 group-hover:text-dark-900";

    if (hasChildren) {
      return (
        <div key={item.key} className={isTopLevel ? "space-y-1" : "space-y-1"}>
          <button
            type="button"
            onClick={() => {
              if (isCollapsed) return;

              if (isTopLevel) {
                setExpandedTopLevel((prev) => (prev === item.key ? null : item.key));
                return;
              }

              setExpandedNested((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
            }}
            className={`theme-sidebar-item menu-item nav-item group relative flex w-full items-center rounded-2xl transition-all duration-300 ${
              isCollapsed ? "justify-center" : "justify-between"
            } ${SIDEBAR_ITEM_PADDING_CLASS} ${isActive ? activeItemClass : baseItemClass}`}
            title={isCollapsed ? item.label : undefined}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className={`theme-sidebar-icon flex items-center justify-center rounded-xl transition-all duration-300 ${SIDEBAR_ICON_CONTAINER_CLASS} ${isActive ? "bg-primary-500/20 text-primary-400 border-primary-500/20" : iconDefaultClass}`}>
                {item.icon}
              </div>
              {!isCollapsed && (
                <span
                  className={`min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap ${
                    isTopLevel ? "font-semibold" : "text-sm font-medium"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </div>
            {!isCollapsed && (
              <div
                className={`rounded-md p-1 transition-all duration-300 ${
                  theme === "dark" ? "text-dark-500 group-hover:text-white" : "text-dark-400 group-hover:text-dark-900"
                } ${isExpanded ? "rotate-0" : "-rotate-90"}`}
              >
                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </div>
            )}
          </button>

          {!isCollapsed && isExpanded && (
            <div className={`theme-sidebar-nested-rail animate-slide-down space-y-1 ${isTopLevel ? "ml-3 pl-2" : "ml-2 pl-2"}`}>
              {item.children?.map((child) => renderNavItem(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    return (
      <NavLink
        key={item.key}
        to={item.to!}
        title={isCollapsed ? item.label : undefined}
        className={({ isActive: linkActive }) => {
          const isSelected = isTopLevel ? activeTopLevelKey === item.key : linkActive;

          return `theme-sidebar-item menu-item nav-item group relative flex items-center rounded-2xl transition-all duration-300 ${
            isCollapsed ? "justify-center" : ""
          } ${SIDEBAR_ITEM_PADDING_CLASS} ${isSelected ? activeItemClass : baseItemClass}`;
        }}
      >
        {() => (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={`theme-sidebar-icon flex items-center justify-center rounded-xl transition-all duration-300 ${SIDEBAR_ICON_CONTAINER_CLASS} ${
                  isCurrentRoute ? "bg-primary-500/20 text-primary-400 border-primary-500/20" : iconDefaultClass
                }`}
              >
                {item.icon}
              </div>
              {!isCollapsed && (
                <span
                  className={`min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap ${
                    isTopLevel ? "font-semibold" : "text-sm font-medium"
                  }`}
                >
                  {item.label}
                </span>
              )}
            </div>
            {!isCollapsed && isCurrentRoute && <div className="absolute right-2.5 h-2 w-2 rounded-full bg-primary-400 animate-pulse" />}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className="sidebar theme-premium-sidebar relative flex h-screen shrink-0 flex-col transition-[width] duration-300 ease-in-out"
      style={{ width: isCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH }}
    >
      <div
        className={`theme-sidebar-header relative z-10 flex items-center px-4 py-5 ${isCollapsed ? "justify-center" : "justify-between"}`}
        style={{ height: APP_HEADER_HEIGHT, borderBottom: `1px solid ${APP_LAYOUT_DIVIDER_COLOR}` }}
      >
        {!isCollapsed && (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={wewinLogo}
              alt="We Win Logo"
              className="h-12 w-auto object-contain transition-all duration-300"
            />
            <p className="heading theme-sidebar-brand-title truncate">WinAudit</p>
          </div>
        )}

        <button
          onClick={toggleSidebar}
          className={`shrink-0 rounded-xl border p-2.5 transition-all duration-300 ${
          theme === "dark"
            ? "border-white/10 bg-white/5 text-dark-400 hover:bg-white/10 hover:text-white"
            : "border-black/10 bg-black/[0.03] text-dark-500 hover:bg-black/[0.05] hover:text-dark-900"
          } ${isCollapsed ? "mx-auto" : "ml-3"}`}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
      </div>

      <nav className="relative z-10 flex flex-1 flex-col overflow-hidden px-3 py-4">
        <div className="theme-sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="space-y-3">
            {!isCollapsed && <p className="heading theme-sidebar-section-label">Navigation</p>}
            {primaryNavigation.map((item) => (
              <div key={item.key} className="pt-1 first:pt-0">
                {renderNavItem(item)}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto shrink-0 pt-3">
          <div className="space-y-3">
            {!isCollapsed && <p className="heading theme-sidebar-section-label">Workspace</p>}
            {secondaryNavigation.map((item) => (
              <div key={item.key} className="pt-1 first:pt-0">
                {renderNavItem(item)}
              </div>
            ))}
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
