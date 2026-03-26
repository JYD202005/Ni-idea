import { usePathname, useRouter } from "expo-router";
import {
  Blocks,
  Building2,
  GaugeCircle,
  HandHeart,
  Newspaper,
  NotebookPenIcon,
  PhoneCallIcon,
  Settings,
} from "lucide-react";
import { Image } from "react-native";
const GEMARLogo = require("../../assets/GEMAR.png");

type NavItem =
  | "inicio"
  | "reportes"
  | "estadisticas"
  | "accesibilidad"
  | "publicaciones"
  | "configuracion"
  | "informes";

const routeToNav: Record<string, NavItem> = {
  "/": "inicio",
  "/reportes": "reportes",
  "/estadisticas": "estadisticas",
  "/publicaciones": "publicaciones",
  "/informes": "informes",
  "/accesibilidad": "accesibilidad",
  "/configuracion": "configuracion",
};

export const SidebarMenu = ({ isOpen = true }: { isOpen?: boolean }) => {
  const pathname = usePathname();
  const active: NavItem = routeToNav[pathname] ?? "inicio";
  const router = useRouter();

  const navigate = (path: string) => {
    router.push(path as any);
  };

  const activeClass =
    "flex items-center gap-4 px-5 py-3.5 bg-white text-[#0B2724] rounded-full font-bold text-sm shadow-[0_4px_15px_rgba(255,255,255,0.2)] transition-all";
  const inactiveClass =
    "group flex items-center gap-4 px-5 py-3.5 text-white/60 hover:text-white hover:bg-white/10 rounded-full font-semibold text-sm transition-all duration-300 hover:translate-x-1";

  return (
    <aside 
      className={`w-[280px] h-screen bg-teal-800 flex flex-col justify-between fixed top-0 z-50 shadow-[4px_0_24px_rgba(0,0,0,0.15)] overflow-hidden transition-all duration-300 ease-in-out`}
      style={{ left: isOpen ? 0 : -280 }}
    >
      {/* --- SECCIÓN SUPERIOR --- */}
      <div className="p-8 pb-0">
        <div className="flex items-center gap-3 mb-8 transition-transform hover:scale-[1.02]">
          <div className="bg-white/10 p-1.5 rounded-xl border border-white/5 shadow-inner flex items-center justify-center">
            <img
              src={typeof GEMARLogo === 'string' ? GEMARLogo : (GEMARLogo?.uri || (Image.resolveAssetSource ? Image.resolveAssetSource(GEMARLogo)?.uri : ''))}
              alt="GEMAR logo"
              className="h-7 w-7"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-2xl tracking-tight text-white drop-shadow-md leading-none">
              G.E.M.A.R
            </span>
            <span className="text-[8px] font-bold text-emerald-400/80 uppercase tracking-[0.25em] mt-1">
              Gestión de Residuos
            </span>
          </div>
        </div>

        <nav className="flex flex-col gap-2">
          <button
            onClick={() => navigate("/")}
            className={active === "inicio" ? activeClass : inactiveClass}
          >
            <Building2
              className={`h-5 w-5 ${active === "inicio" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "inicio" ? 2.5 : 2}
            />
            Inicio
          </button>

          <button
            onClick={() => navigate("/reportes")}
            className={active === "reportes" ? activeClass : inactiveClass}
          >
            <Blocks
              className={`h-5 w-5 ${active === "reportes" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "reportes" ? 2.5 : 2}
            />
            Reportes
          </button>

          <button
            onClick={() => navigate("/informes")}
            className={active === "informes" ? activeClass : inactiveClass}
          >
            <NotebookPenIcon
              className={`h-5 w-5 ${active === "informes" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "informes" ? 2.5 : 2}
            />
            Informes
          </button>

          <button
            onClick={() => navigate("/publicaciones")}
            className={active === "publicaciones" ? activeClass : inactiveClass}
          >
            <Newspaper
              className={`h-5 w-5 ${active === "publicaciones" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "publicaciones" ? 2.5 : 2}
            />
            Publicaciones
          </button>

          <button
            onClick={() => navigate("/estadisticas")}
            className={active === "estadisticas" ? activeClass : inactiveClass}
          >
            <GaugeCircle
              className={`h-5 w-5 ${active === "estadisticas" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "estadisticas" ? 2.5 : 2}
            />
            Estadísticas
          </button>
        </nav>
      </div>

      {/* --- SECCIÓN INFERIOR --- */}
      <div className="p-8 pt-4 flex flex-col gap-4 mt-auto">
        <nav className="flex flex-col gap-1 mb-2">
          <button
            onClick={() => navigate("/accesibilidad")}
            className={
              active === "accesibilidad"
                ? activeClass + " py-3"
                : inactiveClass.replace("py-3.5", "py-3")
            }
          >
            <HandHeart
              className={`h-5 w-5 ${active === "accesibilidad" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "accesibilidad" ? 2.5 : 2}
            />
            Accesibilidad
          </button>
          <button
            onClick={() => navigate("/configuracion")}
            className={
              active === "configuracion"
                ? activeClass + " py-3"
                : inactiveClass.replace("py-3.5", "py-3")
            }
          >
            <Settings
              className={`h-5 w-5 ${active === "configuracion" ? "text-[#0B2724]" : "transition-transform group-hover:scale-110"}`}
              strokeWidth={active === "configuracion" ? 2.5 : 2}
            />
            Configuración
          </button>
        </nav>

        <button
          className="w-full bg-emerald-500 hover:bg-emerald-400 text-[#0B2724] rounded-full py-4 px-4 text-sm font-black transition-all duration-300 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] hover:-translate-y-0.5 active:translate-y-0"
          onClick={() => navigate("/login")}
        >
          REGISTRARSE
        </button>

        <div className="flex justify-center mt-2">
          <a
            href="#"
            className="group flex items-center gap-2 text-white/40 hover:text-emerald-400 transition-colors uppercase tracking-widest text-[10px] font-bold"
          >
            <PhoneCallIcon
              className="h-4 w-4 transition-transform group-hover:rotate-12"
              strokeWidth={2}
            />
            Contactanos
          </a>
        </div>
      </div>
    </aside>
  );
};
