import { useState, useMemo, useEffect } from 'react';
import {
  Users,
  CalendarCheck,
  Cake,
  BellRing,
  Loader2,
  CheckCircle2,
  Search
} from 'lucide-react';

// --- DATOS SIMULADOS (basados en las columnas solicitadas) ---
interface Miembro {
  ID_MIEMBRO: string;
  NOMBRE_COMPLETO: string;
  FECHA_NACIMIENTO: string; // YYYY-MM-DD
  ESTADO: string;
  ETAPA_FORMACION: string;
  ASIST_TOTALES: number;
}

interface Asistencia {
  ID_MIEMBRO: string;
  FECHA: string; // YYYY-MM-DD
  ESTADO: string; // Presente/Ausente
}

const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSyxreCkwP7Upd4-V6Suu6kHGof5QjTvICqNkK4ck61F5o6DU6mtt0F5db7L-nHWCsCIVZJvt2C0meK/pub?gid=776208591&single=true&output=csv";

const SHEET_ASISTENCIAS: Asistencia[] = [
  { ID_MIEMBRO: "M-001", FECHA: "2026-03-15", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-002", FECHA: "2026-03-15", ESTADO: "Ausente" },
  { ID_MIEMBRO: "M-003", FECHA: "2026-03-15", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-004", FECHA: "2026-03-15", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-005", FECHA: "2026-03-15", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-001", FECHA: "2026-03-10", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-002", FECHA: "2026-03-10", ESTADO: "Presente" },
  { ID_MIEMBRO: "M-003", FECHA: "2026-03-10", ESTADO: "Ausente" },
];

function App() {
  const [notifyingIds, setNotifyingIds] = useState<string[]>([]);
  const [notifiedIds, setNotifiedIds] = useState<string[]>([]);

  const [miembros, setMiembros] = useState<Miembro[]>([]);

  useEffect(() => {
    fetch(SHEET_URL)
      .then(res => res.text())
      .then(csv => {
        const lineas = csv.split("\n").filter(l => l.trim() !== "");

        // 👉 encabezados (primera fila)
        const headers = lineas[0].split(",").map(h => h.trim());

        // 👉 filas de datos
        const filas = lineas.slice(1);

        const data: Miembro[] = filas.map(fila => {
          const valores = fila.split(",").map(v => v.trim());

          const filaObj: any = {};
          headers.forEach((header, i) => {
            filaObj[header] = valores[i];
          });

          return {
            ID_MIEMBRO: filaObj["ID_MIEMBRO"],
            NOMBRE_COMPLETO: filaObj["NOMBRE_COMPLETO"],
            FECHA_NACIMIENTO: filaObj["FECHA_NACIMIENTO"],
            ESTADO: filaObj["ESTADO"],
            ETAPA_FORMACION: filaObj["ETAPA_FORMACION"],
            ASIST_TOTALES: Number(filaObj["ASIST_TOTALES"]) || 0
          };
        });

        setMiembros(data);
      })
      .catch(err => console.error("Error cargando sheet:", err));
  }, []);
  // Lógica Tarjetas
  const activosCount = useMemo(() => {
    return miembros.filter(m => m.ESTADO === 'Activo').length;
  }, [miembros]);

  const ultimaAsistenciaStats = useMemo(() => {
    if (SHEET_ASISTENCIAS.length === 0) return { fecha: '-', presentes: 0 };

    // Extraer fechas únicas y ordenar descendente
    const fechas = Array.from(new Set(SHEET_ASISTENCIAS.map(a => a.FECHA)));
    fechas.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    const fechaReciente = fechas[0];

    const presentesConteo = SHEET_ASISTENCIAS.filter(
      a => a.FECHA === fechaReciente && a.ESTADO === 'Presente'
    ).length;

    return { fecha: fechaReciente, presentes: presentesConteo };
  }, []);

  const cumpleanosMesCount = useMemo(() => {
    // Si queremos probar de acuerdo al mes actual de la máquina donde se ejecuta:
    const mesActual = new Date().getMonth() + 1;
    return miembros.filter(m => {
      if (!m.FECHA_NACIMIENTO) return false;
      const partes = m.FECHA_NACIMIENTO.split('-');
      if (partes.length !== 3) return false;
      return parseInt(partes[1], 10) === mesActual;
    }).length;
  }, []);

  // Petición a Webhook
  const handleNotify = async (id: string, nombre: string) => {
    setNotifyingIds(prev => [...prev, id]);
    try {
      // Reemplaza esto con tu URL real de n8n
      const WEBHOOK_URL = 'http://localhost:5678/webhook/notificar';

      // Simulamos una latencia para ver la animación 
      await new Promise(resolve => setTimeout(resolve, 800));

      await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, nombre })
      });
      // Asumimos éxito incluso si n8n no está levantado por propósitos de UI
    } catch (error) {
      console.error('Webhook error:', error);
    } finally {
      setNotifyingIds(prev => prev.filter(nId => nId !== id));
      setNotifiedIds(prev => [...prev, id]);

      // Revertir el estado de "notificado" tras unos segundos si se desea
      setTimeout(() => {
        setNotifiedIds(prev => prev.filter(nId => nId !== id));
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6 md:p-10 transition-colors">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
              Dashboard <span className="text-indigo-600">Iniciados</span>
            </h1>
            <p className="text-slate-500 mt-1">Gestión administrativa y asistencias</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-200 text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Sistema en línea
          </div>
        </header>

        {/* Tarjetas de Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Tarjeta 1 */}
          <div className="relative overflow-hidden bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow group">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-50 rounded-full group-hover:scale-110 transition-transform"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Miembros Activos</p>
                <p className="text-4xl font-bold text-slate-800 mt-2">{activosCount}</p>
              </div>
              <div className="p-4 bg-blue-100/50 text-blue-600 rounded-xl">
                <Users size={28} />
              </div>
            </div>
            <div className="mt-4 relative z-10">
              <span className="text-sm text-slate-500">Del total de registrados en hoja principal</span>
            </div>
          </div>

          {/* Tarjeta 2 */}
          <div className="relative overflow-hidden bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow group">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full group-hover:scale-110 transition-transform"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Última Asistencia</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <p className="text-4xl font-bold text-slate-800">{ultimaAsistenciaStats.presentes}</p>
                  <p className="text-lg text-emerald-600 font-medium">presentes</p>
                </div>
              </div>
              <div className="p-4 bg-emerald-100/50 text-emerald-600 rounded-xl">
                <CalendarCheck size={28} />
              </div>
            </div>
            <div className="mt-4 relative z-10">
              <span className="text-sm text-slate-500">Fecha: {ultimaAsistenciaStats.fecha}</span>
            </div>
          </div>

          {/* Tarjeta 3 */}
          <div className="relative overflow-hidden bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow group">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-50 rounded-full group-hover:scale-110 transition-transform"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Cumpleaños del Mes</p>
                <p className="text-4xl font-bold text-slate-800 mt-2">{cumpleanosMesCount}</p>
              </div>
              <div className="p-4 bg-purple-100/50 text-purple-600 rounded-xl">
                <Cake size={28} />
              </div>
            </div>
            <div className="mt-4 relative z-10">
              <span className="text-sm text-slate-500">Miembros celebrando este mes</span>
            </div>
          </div>

        </div>

        {/* Tabla Principal */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800">Directorio de Miembros</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Buscar miembro..."
                className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all w-full sm:w-64"
                disabled
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Nombre Completo</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Etapa</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Asist. Totales</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {miembros.map((miembro) => {
                  const isNotifying = notifyingIds.includes(miembro.ID_MIEMBRO);
                  const isNotified = notifiedIds.includes(miembro.ID_MIEMBRO);

                  return (
                    <tr key={miembro.ID_MIEMBRO} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500">
                        {miembro.ID_MIEMBRO}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs ring-2 ring-white">
                            {miembro.NOMBRE_COMPLETO.charAt(0)}
                          </div>
                          <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">
                            {miembro.NOMBRE_COMPLETO}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border
                          ${miembro.ETAPA_FORMACION === 'Postulantado' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                          ${miembro.ETAPA_FORMACION === 'Iniciado' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                          ${miembro.ETAPA_FORMACION === 'Aspirantado' ? 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' : ''}
                        `}>
                          {miembro.ETAPA_FORMACION}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-semibold text-sm">
                          {miembro.ASIST_TOTALES}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleNotify(miembro.ID_MIEMBRO, miembro.NOMBRE_COMPLETO)}
                          disabled={isNotifying}
                          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                            ${isNotified
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                              : isNotifying
                                ? 'bg-indigo-50 text-indigo-400 cursor-wait border border-transparent'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-200 active:scale-95 border border-transparent'
                            }
                          `}
                        >
                          {isNotified ? (
                            <>
                              <CheckCircle2 size={16} className="text-emerald-500" />
                              Notificado
                            </>
                          ) : isNotifying ? (
                            <>
                              <Loader2 size={16} className="animate-spin" />
                              Enviando...
                            </>
                          ) : (
                            <>
                              <BellRing size={16} className="group-hover:animate-wiggle" />
                              Notificar
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
