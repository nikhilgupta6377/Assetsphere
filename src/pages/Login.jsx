import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Shield, Lock, Mail, ArrowRight, Check, AlertCircle, KeyRound } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
const Login = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState("admin@dixon.demo");
  const [password, setPassword] = useState("admin123");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [forgotModal, setForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);
  const demoAccounts = [
    { role: "Super Admin", email: "admin@dixon.demo", pass: "admin123", plant: "Chennai Plant", desc: "System administration for Chennai Plant" },
    { role: "IT Administrator", email: "it.admin@dixon.demo", pass: "itadmin123", plant: "Chennai Plant", desc: "Asset lifecycle, registration, and configurations" },
    { role: "Approver", email: "approver@dixon.demo", pass: "approver123", plant: "Chennai Plant", desc: "Physical verification and discrepancy reports for Chennai Plant" }
  ];
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || "Login failed. Please verify credentials.");
    } finally {
      setLoading(false);
    }
  };
  const selectDemoAccount = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setError(null);
  };
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8", children: [
    /* @__PURE__ */ jsxs("div", { className: "sm:mx-auto sm:w-full sm:max-w-md text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 shadow-xl shadow-indigo-500/20 text-white mb-4", children: /* @__PURE__ */ jsx(Shield, { className: "w-8 h-8" }) }),
      /* @__PURE__ */ jsx("h1", { className: "text-2xl font-bold tracking-tight text-white", children: "AssetSphere Enterprise" }),
      /* @__PURE__ */ jsx("p", { className: "mt-1 text-xs text-slate-400", children: "Dixon Technologies \u2014 IT & Infrastructure Asset Lifecycle Management" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-8 sm:mx-auto sm:w-full sm:max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-6 bg-white py-8 px-6 sm:px-8 shadow-2xl rounded-2xl border border-slate-200", children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-lg font-bold text-slate-900", children: "Sign in to your account" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Use your enterprise email and assigned password" })
        ] }),
        error && /* @__PURE__ */ jsxs("div", { className: "mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700", children: [
          /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 shrink-0 mt-0.5 text-rose-600" }),
          /* @__PURE__ */ jsx("span", { children: error })
        ] }),
        /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Enterprise Email" }),
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx(Mail, { className: "w-4 h-4 text-slate-400 absolute left-3 top-3" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "email",
                  required: true,
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  placeholder: "name@dixon.demo",
                  className: "w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-1", children: [
              /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700", children: "Password" }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setForgotModal(true),
                  className: "text-xs text-indigo-600 hover:text-indigo-700 font-medium",
                  children: "Forgot password?"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx(Lock, { className: "w-4 h-4 text-slate-400 absolute left-3 top-3" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "password",
                  required: true,
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  className: "w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex items-center justify-between pt-1", children: /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "checkbox",
                checked: rememberMe,
                onChange: (e) => setRememberMe(e.target.checked),
                className: "w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-600", children: "Remember this device" })
          ] }) }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: loading,
              className: "w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg shadow-sm transition-colors disabled:opacity-50 cursor-pointer",
              children: loading ? /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("div", { className: "w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" }),
                /* @__PURE__ */ jsx("span", { children: "Authenticating..." })
              ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("span", { children: "Sign In" }),
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-4 h-4" })
              ] })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-6 bg-slate-950/80 rounded-2xl p-6 border border-slate-800 shadow-xl", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-4 pb-3 border-b border-slate-800", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("h3", { className: "text-sm font-bold text-white flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(KeyRound, { className: "w-4 h-4 text-indigo-400" }),
              /* @__PURE__ */ jsx("span", { children: "Demo RBAC Test Credentials" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400 mt-0.5", children: "Click any role to autofill login credentials:" })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-800 px-2 py-0.5 rounded-full font-mono font-medium", children: "7 Roles" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-2 max-h-[440px] overflow-y-auto pr-1", children: demoAccounts.map((acc) => {
          const isSelected = email === acc.email;
          return /* @__PURE__ */ jsxs(
            "div",
            {
              onClick: () => selectDemoAccount(acc),
              className: `p-3 rounded-xl border text-left cursor-pointer transition-all ${isSelected ? "bg-indigo-600/15 border-indigo-500 text-white shadow-xs" : "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900 hover:border-slate-700"}`,
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-white", children: acc.role }),
                    /* @__PURE__ */ jsx("span", { className: "text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-800 text-slate-300", children: acc.plant })
                  ] }),
                  isSelected && /* @__PURE__ */ jsx("span", { className: "w-4 h-4 rounded-full bg-indigo-600 flex items-center justify-center text-white", children: /* @__PURE__ */ jsx(Check, { className: "w-2.5 h-2.5" }) })
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400 mt-1 line-clamp-1", children: acc.desc }),
                /* @__PURE__ */ jsxs("div", { className: "mt-2 flex items-center gap-3 text-[10px] font-mono text-slate-400 bg-slate-950/60 p-1.5 rounded-md border border-slate-800/80", children: [
                  /* @__PURE__ */ jsxs("span", { className: "truncate", children: [
                    "Email: ",
                    /* @__PURE__ */ jsx("strong", { className: "text-indigo-300", children: acc.email })
                  ] }),
                  /* @__PURE__ */ jsxs("span", { children: [
                    "Pass: ",
                    /* @__PURE__ */ jsx("strong", { className: "text-indigo-300", children: acc.pass })
                  ] })
                ] })
              ]
            },
            acc.email
          );
        }) })
      ] })
    ] }),
    forgotModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Reset Enterprise Password" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-1", children: "Enter your corporate email address to receive password reset instructions." }),
      resetSuccess ? /* @__PURE__ */ jsxs("div", { className: "mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800", children: [
        "Password reset token dispatched to ",
        /* @__PURE__ */ jsx("strong", { children: resetEmail }),
        ". Please check your inbox or consult IT Helpdesk.",
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              setForgotModal(false);
              setResetSuccess(false);
            },
            className: "mt-3 block w-full py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold text-center",
            children: "Back to Sign In"
          }
        )
      ] }) : /* @__PURE__ */ jsxs("div", { className: "mt-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Corporate Email" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "email",
              value: resetEmail,
              onChange: (e) => setResetEmail(e.target.value),
              placeholder: "name@dixon.demo",
              className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-2 pt-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setForgotModal(false),
              className: "px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setResetSuccess(true),
              className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
              children: "Send Reset Link"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Login
};
