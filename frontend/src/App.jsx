import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export default function App() {
  const [vista, setVista] = useState('dashboard'); // dashboard | proyectos | detalle | nueva-tarea
  const [proyectos, setProyectos] = useState([]);
  const [tareas, setTareas] = useState([]);
  const [proyectoActivo, setProyectoActivo] = useState(null);
  const [error, setError] = useState('');

  // Formularios
  const [nuevoProyecto, setNuevoProyecto] = useState({ nombre: '', descripcion: '' });
  const [nuevaTarea, setNuevaTarea] = useState({ proyecto_id: '', titulo: '', prioridad: 'Media', estado: 'Pendiente' });

  const cargarDatos = async () => {
    try {
      const [resP, resT] = await Promise.all([
        fetch(`${API_URL}/proyectos`),
        fetch(`${API_URL}/tareas`),
      ]);
      const dataP = await resP.json();
      const dataT = await resT.json();
      setProyectos(Array.isArray(dataP) ? dataP : []);
      setTareas(Array.isArray(dataT) ? dataT : []);
      setError('');
    } catch {
      setError('No se pudo conectar con el Backend. Asegúrate de que node server.js esté encendido.');
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Crear proyecto
  const handleCrearProyecto = async (e) => {
    e.preventDefault();
    if (!nuevoProyecto.nombre.trim()) {
      setError('El nombre del proyecto es obligatorio.');
      return;
    }
    const res = await fetch(`${API_URL}/proyectos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevoProyecto),
    });
    if (res.ok) {
      setNuevoProyecto({ nombre: '', descripcion: '' });
      setError('');
      await cargarDatos();
    } else {
      const err = await res.json();
      setError(err.error || 'Error al crear el proyecto');
    }
  };

  // Eliminar proyecto
  const handleEliminarProyecto = async (id) => {
    await fetch(`${API_URL}/proyectos/${id}`, { method: 'DELETE' });
    if (proyectoActivo?.id === id) setProyectoActivo(null);
    await cargarDatos();
  };

  // Crear tarea
  const handleCrearTarea = async (e) => {
    e.preventDefault();
    if (!nuevaTarea.proyecto_id || !nuevaTarea.titulo.trim()) {
      setError('Debes seleccionar un proyecto y escribir el título de la tarea.');
      return;
    }
    const res = await fetch(`${API_URL}/tareas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevaTarea),
    });
    if (res.ok) {
      setNuevaTarea({ proyecto_id: proyectoActivo?.id || '', titulo: '', prioridad: 'Media', estado: 'Pendiente' });
      setError('');
      await cargarDatos();
      setVista(proyectoActivo ? 'detalle' : 'dashboard');
    } else {
      const err = await res.json();
      setError(err.error || 'Error al crear la tarea');
    }
  };

  // Cambiar estado de tarea
  const handleCambiarEstado = async (tarea, nuevoEstado) => {
    await fetch(`${API_URL}/tareas/${tarea.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    await cargarDatos();
  };

  // Eliminar tarea
  const handleEliminarTarea = async (id) => {
    await fetch(`${API_URL}/tareas/${id}`, { method: 'DELETE' });
    await cargarDatos();
  };

  const pendientes = tareas.filter((t) => t.estado === 'Pendiente').length;
  const enProgreso = tareas.filter((t) => t.estado === 'En Progreso').length;
  const completadas = tareas.filter((t) => t.estado === 'Completada').length;
  const tareasDelProyecto = proyectoActivo
    ? tareas.filter((t) => t.proyecto_id === proyectoActivo.id)
    : [];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* Navbar Responsiva */}
      <header className="bg-slate-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight">TaskFlow <span className="text-sky-400 font-normal text-sm">CUN Cloud</span></h1>
          <nav className="flex flex-wrap gap-2 text-sm">
            <button onClick={() => setVista('dashboard')} className={`px-3 py-1.5 rounded ${vista === 'dashboard' ? 'bg-sky-500 font-semibold' : 'hover:bg-slate-800'}`}>Dashboard</button>
            <button onClick={() => setVista('proyectos')} className={`px-3 py-1.5 rounded ${vista === 'proyectos' ? 'bg-sky-500 font-semibold' : 'hover:bg-slate-800'}`}>Proyectos</button>
            <button onClick={() => { setNuevaTarea({ ...nuevaTarea, proyecto_id: proyectoActivo?.id || '' }); setVista('nueva-tarea'); }} className={`px-3 py-1.5 rounded ${vista === 'nueva-tarea' ? 'bg-sky-500 font-semibold' : 'hover:bg-slate-800'}`}>+ Nueva Tarea</button>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 rounded bg-red-100 border border-red-300 text-red-800 text-sm">
            {error}
          </div>
        )}

        {/* VISTA 1: DASHBOARD */}
        {vista === 'dashboard' && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold">Resumen General</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="text-xs uppercase text-slate-500 font-semibold">Proyectos</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{proyectos.length}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="text-xs uppercase text-amber-600 font-semibold">Pendientes</p>
                <p className="text-3xl font-bold text-amber-600 mt-1">{pendientes}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="text-xs uppercase text-sky-600 font-semibold">En Progreso</p>
                <p className="text-3xl font-bold text-sky-600 mt-1">{enProgreso}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="text-xs uppercase text-emerald-600 font-semibold">Completadas</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{completadas}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg shadow-sm border">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-lg">Proyectos Recientes</h3>
                <button onClick={() => setVista('proyectos')} className="text-sm text-sky-600 hover:underline">Ver todos</button>
              </div>
              {proyectos.length === 0 ? (
                <p className="text-slate-500 text-sm">Aún no tienes proyectos. Ve a "Proyectos" para crear el primero.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {proyectos.map((p) => (
                    <div key={p.id} className="p-4 border rounded-lg hover:border-sky-400 transition cursor-pointer" onClick={() => { setProyectoActivo(p); setVista('detalle'); }}>
                      <h4 className="font-bold text-slate-900">{p.nombre}</h4>
                      <p className="text-sm text-slate-500 mt-1">{p.descripcion || 'Sin descripción'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* VISTA 2: GESTIÓN DE PROYECTOS */}
        {vista === 'proyectos' && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold">Gestión de Proyectos</h2>
            <form onSubmit={handleCrearProyecto} className="bg-white p-5 rounded-lg shadow-sm border space-y-3">
              <h3 className="font-semibold">Crear Nuevo Proyecto</h3>
              <input
                type="text"
                placeholder="Nombre del proyecto (obligatorio)"
                value={nuevoProyecto.nombre}
                onChange={(e) => setNuevoProyecto({ ...nuevoProyecto, nombre: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <input
                type="text"
                placeholder="Descripción breve (opcional)"
                value={nuevoProyecto.descripcion}
                onChange={(e) => setNuevoProyecto({ ...nuevoProyecto, descripcion: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button type="submit" className="bg-slate-900 text-white px-4 py-2 rounded text-sm font-medium hover:bg-slate-800">
                Guardar Proyecto
              </button>
            </form>

            <div className="space-y-3">
              {proyectos.map((p) => (
                <div key={p.id} className="bg-white p-4 rounded-lg shadow-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-lg">{p.nombre}</h4>
                    <p className="text-sm text-slate-500">{p.descripcion || 'Sin descripción'}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setProyectoActivo(p); setVista('detalle'); }} className="bg-sky-500 text-white px-3 py-1.5 rounded text-sm hover:bg-sky-600">Ver Tareas</button>
                    <button onClick={() => handleEliminarProyecto(p.id)} className="bg-red-500 text-white px-3 py-1.5 rounded text-sm hover:bg-red-600">Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VISTA 3: DETALLE DE PROYECTO Y TAREAS */}
        {vista === 'detalle' && proyectoActivo && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <button onClick={() => setVista('proyectos')} className="text-sm text-sky-600 hover:underline mb-1">← Volver a Proyectos</button>
                <h2 className="text-2xl font-bold">{proyectoActivo.nombre}</h2>
                <p className="text-slate-500 text-sm">{proyectoActivo.descripcion}</p>
              </div>
              <button onClick={() => { setNuevaTarea({ ...nuevaTarea, proyecto_id: proyectoActivo.id }); setVista('nueva-tarea'); }} className="bg-sky-500 text-white px-4 py-2 rounded text-sm font-medium hover:bg-sky-600">
                + Agregar Tarea
              </button>
            </div>

            {tareasDelProyecto.length === 0 ? (
              <div className="bg-white p-6 rounded-lg border text-center text-slate-500 text-sm">
                Este proyecto aún no tiene tareas.
              </div>
            ) : (
              <div className="space-y-3">
                {tareasDelProyecto.map((t) => (
                  <div key={t.id} className="bg-white p-4 rounded-lg shadow-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{t.titulo}</p>
                      <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded font-medium ${t.prioridad === 'Alta' ? 'bg-red-100 text-red-700' : t.prioridad === 'Media' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-700'}`}>
                        Prioridad: {t.prioridad}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={t.estado}
                        onChange={(e) => handleCambiarEstado(t, e.target.value)}
                        className="border rounded px-2 py-1 text-sm bg-white"
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="En Progreso">En Progreso</option>
                        <option value="Completada">Completada</option>
                      </select>
                      <button onClick={() => handleEliminarTarea(t.id)} className="text-red-600 hover:underline text-sm px-2">Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VISTA 4: FORMULARIO DE NUEVA TAREA */}
        {vista === 'nueva-tarea' && (
          <section className="max-w-lg mx-auto">
            <h2 className="text-2xl font-bold mb-4">Registrar Nueva Tarea</h2>
            <form onSubmit={handleCrearTarea} className="bg-white p-5 rounded-lg shadow-sm border space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Proyecto</label>
                <select
                  value={nuevaTarea.proyecto_id}
                  onChange={(e) => setNuevaTarea({ ...nuevaTarea, proyecto_id: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Selecciona un proyecto --</option>
                  {proyectos.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Título de la tarea</label>
                <input
                  type="text"
                  placeholder="Ej. Subir proyecto a Firebase"
                  value={nuevaTarea.titulo}
                  onChange={(e) => setNuevaTarea({ ...nuevaTarea, titulo: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Prioridad</label>
                <select
                  value={nuevaTarea.prioridad}
                  onChange={(e) => setNuevaTarea({ ...nuevaTarea, prioridad: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm bg-white"
                >
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-sky-500 text-white px-4 py-2 rounded text-sm font-medium hover:bg-sky-600">Guardar Tarea</button>
                <button type="button" onClick={() => setVista('dashboard')} className="border px-4 py-2 rounded text-sm hover:bg-slate-50">Cancelar</button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}