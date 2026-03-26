import { Leaf, MapPin, Recycle, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { MainLayout } from "../components/MainLayout";
import { supabase } from "../supabaseClient";

export const Home = () => {
  // ==========================================
  // 1. ESTADOS PARA LAS MÉTRICAS Y LOCALIDAD
  // ==========================================
  const [ciudadesDisponibles, setCiudadesDisponibles] = useState<string[]>([]);
  const [localidad, setLocalidad] = useState<string>("Puerto Peñasco");
  const [basuraTotalTon, setBasuraTotalTon] = useState<string>("0.0");
  const [usuariosActivos, setUsuariosActivos] = useState<number>(0);
  const [areasRecuperadas, setAreasRecuperadas] = useState<number>(0);
  const [puntosPendientes, setPuntosPendientes] = useState<number>(0);
  const [topBasura, setTopBasura] = useState<
    { nombre: string; porcentaje: number; color: string }[]
  >([]);

  // Estado para la gráfica de Racha Ecológica (Últimos 5 meses dinámicos)
  const [rachaMeses, setRachaMeses] = useState<
    { mes: string; porcentaje: number; count: number }[]
  >([]);

  // ==========================================
  // 2. EFECTO INICIAL: CARGAR CIUDADES
  // ==========================================
  useEffect(() => {
    async function fetchCiudades() {
      const { data } = await supabase.from("ciudad").select("nombre");
      if (data && data.length > 0) {
        const nombres = data.map((c) => c.nombre);
        setCiudadesDisponibles(nombres);
        if (!nombres.includes(localidad)) {
          setLocalidad(nombres[0]);
        }
      }
    }
    fetchCiudades();
  }, []);

  // ==========================================
  // 3. EFECTO PRINCIPAL: DATOS POR LOCALIDAD
  // ==========================================
  useEffect(() => {
    async function fetchEstadisticas() {
      if (!localidad) return;

      // 1. Obtener Reportes (Áreas, Basura y Fechas para la Racha)
      const { data: reportes } = await supabase
        .from("reportes")
        .select(
          `
          cantidad_basura_total, 
          id_user,
          updated_at,
          localizacion!inner( ciudad!inner(nombre) )
        `,
        )
        .eq("localizacion.ciudad.nombre", localidad);

      if (reportes) {
        setAreasRecuperadas(reportes.length);
        const sumaKg = reportes.reduce(
          (acc, rep) => acc + (rep.cantidad_basura_total || 0),
          0,
        );
        setBasuraTotalTon((sumaKg / 1000).toFixed(1));

        // Calcular Racha Ecológica (Últimos 5 meses)
        const mesesNombres = [
          "Ene",
          "Feb",
          "Mar",
          "Abr",
          "May",
          "Jun",
          "Jul",
          "Ago",
          "Sep",
          "Oct",
          "Nov",
          "Dic",
        ];
        const hoy = new Date();
        const ultimos5Meses: { mes: string; year: number; count: number }[] =
          [];
        // Crear estructura de los últimos 5 meses
        for (let i = 4; i >= 0; i--) {
          const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
          ultimos5Meses.push({
            mes: mesesNombres[d.getMonth()],
            year: d.getFullYear(),
            count: 0,
          });
        }

        // Llenar datos contando los reportes por mes
        reportes.forEach((rep) => {
          const fechaRep = new Date(rep.updated_at);
          const mesIndex = ultimos5Meses.findIndex(
            (m) =>
              m.mes === mesesNombres[fechaRep.getMonth()] &&
              m.year === fechaRep.getFullYear(),
          );
          if (mesIndex !== -1) {
            ultimos5Meses[mesIndex].count += 1;
          }
        });

        // Calcular alturas relativas al mes más alto para la gráfica
        const maxCount = Math.max(...ultimos5Meses.map((m) => m.count), 1);
        const rachaCalculada = ultimos5Meses.map((m) => ({
          mes: m.mes,
          count: m.count,
          porcentaje: Math.max((m.count / maxCount) * 100, 10),
        }));

        setRachaMeses(rachaCalculada);
      }

      // 2. Obtener Denuncias Pendientes
      const { count: countDenuncias } = await supabase
        .from("denuncias")
        .select(`id_denuncias, localizacion!inner(ciudad!inner(nombre))`, {
          count: "exact",
          head: true,
        })
        .eq("estado", "Pendiente")
        .eq("localizacion.ciudad.nombre", localidad);

      setPuntosPendientes(countDenuncias || 0);

      // 3. Obtener Usuarios Activos
      const { data: contribuyentes } = await supabase
        .from("contribuyentes")
        .select(
          `
          id_user,
          reportes!inner( localizacion!inner(ciudad!inner(nombre)) )
        `,
        )
        .eq("estado", "Aceptado")
        .eq("reportes.localizacion.ciudad.nombre", localidad);

      const usuariosUnicos = new Set([
        ...(reportes?.map((r) => r.id_user) || []),
        ...(contribuyentes?.map((c: any) => c.id_user) || []),
      ]);
      setUsuariosActivos(usuariosUnicos.size);

      // 4. Calcular Top Basura
      const { data: desechos } = await supabase
        .from("desechos")
        .select(
          `
          cantidad, 
          tipos_desechos(nombre),
          reportes!inner( localizacion!inner(ciudad!inner(nombre)) )
        `,
        )
        .eq("reportes.localizacion.ciudad.nombre", localidad);

      if (desechos && desechos.length > 0) {
        const totalesPorTipo: Record<string, number> = {};
        let sumaTotal = 0;

        desechos.forEach((d: any) => {
          const nombreTipo = d.tipos_desechos?.nombre || "Otros";
          const cant = d.cantidad || 0;
          totalesPorTipo[nombreTipo] = (totalesPorTipo[nombreTipo] || 0) + cant;
          sumaTotal += cant;
        });

        const colores = [
          "bg-cyan-400",
          "bg-green-400",
          "bg-[#F4A261]",
          "bg-teal-300",
        ];
        const listado = Object.keys(totalesPorTipo)
          .map((nombre) => ({
            nombre,
            cantidad: totalesPorTipo[nombre],
            porcentaje:
              sumaTotal > 0
                ? Math.round((totalesPorTipo[nombre] / sumaTotal) * 100)
                : 0,
          }))
          .sort((a, b) => b.cantidad - a.cantidad)
          .slice(0, 3)
          .map((item, index) => ({
            ...item,
            color: colores[index % colores.length],
          }));

        setTopBasura(listado);
      } else {
        setTopBasura([]);
      }
    }

    fetchEstadisticas();
  }, [localidad]);

  return (
    <MainLayout>
      {/* Title & Global Score Section */}
      <div className="flex flex-col items-center text-center mb-16 mt-8 md:mb-24 md:mt-12 gap-10">
        <div className="max-w-4xl flex flex-col items-center">
          <h1 className="text-5xl md:text-[4.5rem] lg:text-[5.5rem] font-black text-slate-900 tracking-tight leading-[1.05] mb-6">
            Bienvenido a <br />
            <span className="text-teal-700 italic font-serif">
              G.E.M.A.R
            </span>
          </h1>
          <p className="text-slate-500 text-lg md:text-xl lg:text-2xl leading-relaxed max-w-2xl font-medium">
            Gestor Ecológico para el Medio Ambiente y el Reciclaje. <br className="hidden md:block" />
            Comunidad que inspira, tecnología que limpia.
          </p>
        </div>

        {/* Global Score Card */}
        <div className="bg-[#EBF6F9] rounded-[2rem] p-6 px-10 flex items-center justify-center gap-8 shadow-sm border border-white max-w-sm w-full transition-transform hover:scale-105">
          <div className="flex flex-col text-center">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-[0.2em] mb-1 leading-tight">
              Puntaje Global
            </span>
            <span className="text-[4.5rem] font-black text-slate-900 leading-none tracking-tighter">
              88
            </span>
          </div>
          {/* Pill graphic */}
          <div className="h-24 w-10 bg-white/50 rounded-full p-1 shadow-inner relative overflow-hidden shrink-0">
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-100/50 to-transparent"></div>
            <div className="w-full h-[88%] bg-gradient-to-b from-cyan-400 to-teal-700 rounded-full shadow-md absolute bottom-1 left-0 right-0 mx-auto w-[calc(100%-8px)]"></div>
          </div>
        </div>
      </div>

      {/* Active Projects Section (TU CÓDIGO ORIGINAL AQUÍ ARRIBA) */}
      <div className="relative">
        <div className="flex flex-col md:flex-row md:justify-between items-start md:items-end mb-4 md:mb-8 gap-1 md:gap-0">
          <h2 className="text-3xl md:text-[1.7rem] font-black text-slate-900 tracking-tight">
            Proyectos Activos
          </h2>
          <a
            href="#"
            className="text-sm md:text-xs font-bold text-teal-800 hover:text-teal-900 transition-colors tracking-wide underline decoration-teal-800/30 underline-offset-4"
          >
            Ver Todos los Programas
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-10">
          {/* Proj 1 */}
          <div className="rounded-3xl overflow-hidden relative group cursor-pointer aspect-[4/3] shadow-[0_4px_20px_-5px_rgba(0,0,0,0.1)]">
            <img
              src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=60"
              alt="Beach Cleanup"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute top-6 left-6">
              <span className="bg-white/95 backdrop-blur-sm text-slate-800 text-[9px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
                En Proceso
              </span>
            </div>
          </div>

          {/* Proj 2 */}
          <div className="rounded-3xl overflow-hidden relative group cursor-pointer aspect-[4/3] shadow-[0_4px_20px_-5px_rgba(0,0,0,0.1)]">
            <img
              src="https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800&auto=format&fit=crop&q=60"
              alt="Solar Farm"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute top-6 left-6">
              <span className="bg-white/95 backdrop-blur-sm text-slate-800 text-[9px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
                90% Financiado
              </span>
            </div>
          </div>

          {/* Proj 3 */}
          <div className="rounded-3xl overflow-hidden relative group cursor-pointer aspect-[4/3] shadow-[0_4px_20px_-5px_rgba(0,0,0,0.1)] bg-teal-900">
            <img
              src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop&q=60"
              alt="Ocean Conservation"
              className="w-full h-full object-cover opacity-60 mix-blend-overlay transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute top-6 left-6">
              <span className="bg-white/95 backdrop-blur-sm text-slate-800 text-[9px] font-bold px-3.5 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
                Nuevo Lanzamiento
              </span>
            </div>
          </div>
        </div>

        {/* Text Section (TU TEXTO ORIGINAL) */}
        <div className="mb-12">
          <h2 className="text-[1.7rem] font-black text-slate-900 tracking-tight mb-4">
            El Problema y Nuestra Solución
          </h2>
          <p className="text-slate-500 text-base text-justify leading-relaxed max-w-6xl font-medium">
            Nuestro entorno merece tecnología de primer nivel. Todos amamos
            disfrutar de parques limpios, áreas verdes llenas de vida y calles
            impecables. Sin embargo, los residuos abandonados afectan nuestro
            ecosistema local y la imagen de nuestra comunidad.
            <br />
            <br />
            Ahí es donde entra G.E.M.A.R. Somos una plataforma digital 100%
            gratuita diseñada para que ciudadanos locales y visitantes trabajen
            en equipo con los gestores de limpieza. Si ves basura, ya no tienes
            que ignorarla; ahora tienes el poder de solucionarlo en segundos.
          </p>
        </div>

        {/* Header Estadísticas + Filtro Localidad */}
        <div className="flex flex-col md:flex-row md:justify-between items-start md:items-end mb-8 gap-4 md:gap-0">
          <h1 className="text-4xl md:text-[2.6rem] font-black text-slate-900 tracking-tight leading-tight">
            Impacto{" "}
            <span className="text-teal-700 italic font-serif">Ambiental</span>
          </h1>

          <div className="flex items-center gap-4 pb-2">
            <div className="flex items-center bg-slate-100 rounded-xl px-2 py-1">
              <MapPin className="h-4 w-4 text-slate-400 ml-2" />
              <select
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                className="bg-transparent border-none text-slate-700 font-bold focus:ring-0 cursor-pointer text-sm outline-none pl-2 pr-4 py-1"
              >
                {ciudadesDisponibles.map((ciudad) => (
                  <option key={ciudad} value={ciudad}>
                    {ciudad}
                  </option>
                ))}
              </select>
            </div>
            <a
              href="#"
              className="text-xs font-bold text-teal-800 hover:text-teal-900 transition-colors tracking-wide underline decoration-teal-800/30 underline-offset-4 hidden md:block"
            >
              Ver Mapa Completo
            </a>
          </div>
        </div>

        {/* ESTADÍSTICAS REALES FILTRADAS DINÁMICAS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16 relative">
          {/* Column 1: Impacto y Comunidad */}
          <div className="flex flex-col gap-8 h-full">
            {/* Card 1: Basura Total */}
            <div className="bg-white rounded-3xl p-7 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] border border-slate-100 flex flex-col relative h-[250px]">
              <div className="absolute top-7 right-7">
                <div className="bg-teal-100 text-teal-800 text-[9px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest">
                  Métrica Local
                </div>
              </div>
              <div className="text-slate-800 mb-6">
                <Leaf className="h-7 w-7 mb-3 text-teal-600" strokeWidth={2} />
                <h3 className="text-[1.1rem] font-bold text-slate-900 leading-tight">
                  Residuos Retirados
                  <br />
                  del Ecosistema
                </h3>
              </div>

              <div className="mt-auto">
                <span className="text-4xl font-black text-slate-900 block tracking-tight">
                  {basuraTotalTon}{" "}
                  <span className="text-2xl text-slate-500">Ton</span>
                </span>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-2 leading-relaxed border-t border-slate-100 pt-2">
                  ¡Equivale al peso de{" "}
                  {Math.max(0, Math.round(parseFloat(basuraTotalTon) / 1.2))}{" "}
                  autos compactos!
                </p>
              </div>
            </div>

            {/* Card 2: Fuerza Ciudadana */}
            <div className="bg-white rounded-3xl p-7 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] border border-slate-100 flex items-center gap-7 h-[150px]">
              <div className="h-16 w-16 bg-[#F4A261] rounded-full flex items-center justify-center text-white shadow-inner shrink-0">
                <Users className="h-7 w-7 fill-current opacity-90" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] block mb-1">
                  Fuerza Ciudadana
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-slate-900 leading-none tracking-tight">
                    {usuariosActivos}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Héroes activos
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium block mt-1">
                  Colaborando en {localidad}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Lo que más recuperamos */}
          <div className="bg-teal-800 rounded-3xl p-8 text-white flex flex-col shadow-lg h-full relative overflow-hidden">
            <div className="relative z-10">
              <Recycle
                className="h-8 w-8 mb-5 text-teal-100"
                strokeWidth={1.5}
              />
              <h3 className="text-[1.7rem] font-bold mb-2 leading-tight">
                Lo que más
                <br />
                recuperamos
              </h3>
              <p className="text-teal-200/80 text-sm font-medium leading-relaxed mt-2">
                Clasificación de residuos en la zona.
              </p>
            </div>

            <div className="relative z-10 mt-auto flex flex-col gap-5">
              {topBasura.length > 0 ? (
                topBasura.map((item, index) => (
                  <div key={index}>
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-teal-100/90">
                        {item.nombre}
                      </span>
                      <span className="text-sm font-bold text-white">
                        {item.porcentaje}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-teal-900/50 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                        style={{ width: `${item.porcentaje}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-teal-200/60 mt-4 italic">
                  No hay datos registrados en {localidad}.
                </p>
              )}
            </div>
            <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-teal-600 rounded-full opacity-30 blur-[60px]"></div>
          </div>

          {/* Column 3: Zonas Recuperadas y Racha Dinámica */}
          <div className="bg-[#DCEAEF] rounded-3xl p-8 flex flex-col h-full relative overflow-hidden">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-xl font-bold text-slate-800">
                Zonas
                <br />
                Recuperadas
              </h3>
              <MapPin className="text-teal-700 h-6 w-6" />
            </div>

            <div className="flex items-baseline gap-2 mb-2 z-10">
              <span className="text-5xl font-black text-slate-900">
                {areasRecuperadas}
              </span>
              <span className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                Áreas Limpias
              </span>
            </div>

            {puntosPendientes > 0 ? (
              <span className="text-[11px] font-bold text-red-500 bg-red-100 px-2 py-1 rounded-md w-fit z-10 shadow-sm">
                {puntosPendientes} puntos críticos en atención
              </span>
            ) : (
              <span className="text-[11px] font-bold text-teal-600 bg-teal-100 px-2 py-1 rounded-md w-fit z-10 shadow-sm">
                ¡Todo limpio por ahora!
              </span>
            )}

            {/* Gráfica de Racha Ecológica Totalmente Dinámica */}
            <div className="flex items-end justify-between flex-1 mt-auto px-1 pb-6 relative z-10 max-h-[180px]">
              {rachaMeses.map((mes, index) => {
                const isCurrentMonth = index === rachaMeses.length - 1;
                return (
                  <div
                    key={index}
                    className={`w-[18%] rounded-t-xl transition-all relative group shadow-sm flex flex-col justify-end ${isCurrentMonth ? "bg-[#1A616F]" : "bg-teal-700/80 hover:bg-teal-700"}`}
                    style={{ height: `${mes.porcentaje}%` }}
                  >
                    <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-700">
                      {mes.mes}
                    </span>
                    <span className="absolute -top-12 left-1/2 -translate-x-1/2 text-[9px] font-bold bg-slate-800 text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                      {mes.count} reportes
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t-2 border-slate-300/30 pt-4 mt-2 relative z-10">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-relaxed flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Racha Ecológica
              </span>
              <span className="text-[1.1rem] font-black text-teal-800">
                {rachaMeses.length > 0 &&
                  rachaMeses[rachaMeses.length - 1].count >
                  (rachaMeses[rachaMeses.length - 2]?.count || 0)
                  ? "Creciendo"
                  : "Estable"}
              </span>
            </div>
          </div>
        </div>

      </div>
    </MainLayout>
  );
};
