import { jsx, jsxs } from "react/jsx-runtime";
const StatusBadge = ({ status, size = "md" }) => {
  let colorClass = "text-slate-700 bg-slate-100 border-slate-200";
  let dotClass = "bg-slate-400";
  switch (status) {
    case "Available":
      colorClass = "text-emerald-700 bg-emerald-50/80 border-emerald-200";
      dotClass = "bg-emerald-600";
      break;
    case "Assigned":
      colorClass = "text-blue-700 bg-blue-50/80 border-blue-200";
      dotClass = "bg-blue-600";
      break;
    case "Reserved":
      colorClass = "text-purple-700 bg-purple-50/80 border-purple-200";
      dotClass = "bg-purple-600";
      break;
    case "Under Maintenance":
      colorClass = "text-amber-800 bg-amber-50/80 border-amber-200";
      dotClass = "bg-amber-600";
      break;
    case "Damaged":
      colorClass = "text-rose-700 bg-rose-50/80 border-rose-200";
      dotClass = "bg-rose-600";
      break;
    case "Retired":
      colorClass = "text-slate-600 bg-slate-100 border-slate-200";
      dotClass = "bg-slate-500";
      break;
    case "Pending Approval":
    case "Pending":
    case "Requested":
    case "Under Review":
      colorClass = "text-amber-800 bg-amber-50 border-amber-200";
      dotClass = "bg-amber-600";
      break;
    case "Approved":
      colorClass = "text-emerald-700 bg-emerald-50 border-emerald-200";
      dotClass = "bg-emerald-600";
      break;
    case "Completed":
    case "Received":
      colorClass = "text-emerald-700 bg-emerald-50 border-emerald-200";
      dotClass = "bg-emerald-600";
      break;
    case "Rejected":
    case "Cancelled":
      colorClass = "text-rose-700 bg-rose-50 border-rose-200";
      dotClass = "bg-rose-600";
      break;
    case "In Transit":
      colorClass = "text-cyan-700 bg-cyan-50 border-cyan-200";
      dotClass = "bg-cyan-600";
      break;
    case "Active":
    case "Compliant":
      colorClass = "text-emerald-700 bg-emerald-50 border-emerald-200";
      dotClass = "bg-emerald-600";
      break;
    case "Expiring Soon":
    case "Warning":
      colorClass = "text-amber-800 bg-amber-50 border-amber-200";
      dotClass = "bg-amber-600";
      break;
    case "Expired":
    case "Non-Compliant":
      colorClass = "text-rose-700 bg-rose-50 border-rose-200";
      dotClass = "bg-rose-600";
      break;
    case "Renewal Pending":
      colorClass = "text-orange-800 bg-orange-50 border-orange-200";
      dotClass = "bg-orange-600";
      break;
    case "Allocated":
      colorClass = "text-blue-700 bg-blue-50 border-blue-200";
      dotClass = "bg-blue-600";
      break;
    case "Reassigned":
      colorClass = "text-purple-700 bg-purple-50 border-purple-200";
      dotClass = "bg-purple-600";
      break;
    case "Released":
    case "Archived":
      colorClass = "text-slate-600 bg-slate-100 border-slate-200";
      dotClass = "bg-slate-500";
      break;
    default:
      colorClass = "text-slate-700 bg-slate-100 border-slate-200";
      dotClass = "bg-slate-400";
  }
  const px = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs";
  return /* @__PURE__ */ jsxs("span", { className: `inline-flex items-center gap-1.5 font-medium border rounded-md whitespace-nowrap ${px} ${colorClass}`, children: [
    /* @__PURE__ */ jsx("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}` }),
    /* @__PURE__ */ jsx("span", { children: status })
  ] });
};
const ConditionBadge = ({ condition }) => {
  let badgeClass = "text-slate-600 bg-slate-50 border-slate-200";
  if (condition === "New") {
    badgeClass = "text-emerald-700 bg-emerald-50 border-emerald-200";
  } else if (condition === "Good") {
    badgeClass = "text-blue-700 bg-blue-50 border-blue-200";
  } else if (condition === "Fair") {
    badgeClass = "text-amber-700 bg-amber-50 border-amber-200";
  } else if (condition === "Poor" || condition === "Damaged") {
    badgeClass = "text-rose-700 bg-rose-50 border-rose-200";
  }
  return /* @__PURE__ */ jsx("span", { className: `inline-flex items-center px-2 py-0.5 text-xs font-medium border rounded-md ${badgeClass}`, children: condition });
};
export {
  ConditionBadge,
  StatusBadge
};
