
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { getAlumnos, getCursos, getAsistencias, registrarAsistencia, saveAlumno, saveCurso, deleteAlumno, deleteCurso } from './services/gasService';

// Acceso a jsPDF global
declare var jspdf: any;

const ADMIN_PASS = "tomauno2026";
const FACE_MODELS_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
const LOGO_URL = 'https://lh3.googleusercontent.com/d/1PubrljycPnpeP2PAOHd3qX4MYfQtzlSq';
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const SOUNDS = {
  success: "data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YREAAAAA/5//f/9//3//f/9//3//f/8=",
  error: "data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YREAAAAAf39/f39/f39/f39/f39/f38="
};

const playSound = (type: 'success' | 'error') => {
  const audio = new Audio(SOUNDS[type]);
  audio.play().catch(() => {});
};

const getFormattedDate = (date: Date = new Date()) => {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
};

const App: React.FC = () => {
  const [mode, setMode] = useState<'kiosco' | 'admin'>(localStorage.getItem('tomauno_admin') === 'true' ? 'admin' : 'kiosco');
  const [alumnos, setAlumnos] = useState<any[]>([]);
  const [cursos, setCursos] = useState<any[]>([]);
  const [asistencias, setAsistencias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ text: '', type: '' });
  const [modelsLoaded, setModelsLoaded] = useState(false);
  
  const [showAlumnoForm, setShowAlumnoForm] = useState(false);
  const [showCursoForm, setShowCursoForm] = useState(false);
  const [showPinPad, setShowPinPad] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [showFaceAuth, setShowFaceAuth] = useState(false);
  const [showAdminAuth, setShowAdminAuth] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [selectedDias, setSelectedDias] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        // @ts-ignore
        await faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODELS_URL);
        // @ts-ignore
        await faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODELS_URL);
        // @ts-ignore
        await faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODELS_URL);
        setModelsLoaded(true);
      } catch (e) { console.error("FaceAPI error", e); }
    };
    loadModels();
    initializeData();
  }, []);

  useEffect(() => {
    if (!showPinPad) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (/[0-9]/.test(key)) {
        setActiveKey(key);
        setTimeout(() => setActiveKey(null), 150);
        if (pinInput.length < 4) setPinInput(prev => prev + key);
      } else if (key === 'Backspace') {
        setPinInput(prev => prev.slice(0, -1));
      } else if (key === 'Enter') {
        if (pinInput.length === 4) handlePinSubmit(pinInput);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPinPad, pinInput]);

  const initializeData = async () => {
    setLoading(true);
    try {
      const [a, c, as] = await Promise.all([getAlumnos(), getCursos(), getAsistencias()]);
      setAlumnos(Array.isArray(a) ? a : []);
      setCursos(Array.isArray(c) ? c : []);
      setAsistencias(Array.isArray(as) ? as : []);
    } catch (e) { notify("Error de conexión", "error"); }
    setLoading(false);
  };

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setStatus({ text, type });
    playSound(type);
    setTimeout(() => setStatus({ text: '', type: '' }), 4000);
  };

  const processAttendance = async (alumno: any, metodo: string) => {
    setIsSubmitting(true);
    const curso = cursos.find(c => String(c.id).trim() === String(alumno.cursoId).trim());
    const now = new Date();
    const fechaActual = getFormattedDate(now);
    const data = {
      id: Date.now().toString(),
      alumnoId: String(alumno.id).trim(),
      nombreCompleto: `${alumno.nombre} ${alumno.apellido}`,
      cursoId: String(alumno.cursoId).trim(),
      cursoNombre: curso?.nombre || 'General',
      fecha: fechaActual,
      hora: now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
      metodo: metodo
    };
    
    const res = await registrarAsistencia(data);
    if (res.success) {
      notify(`${alumno.nombre.toUpperCase()} PRESENTE`, 'success');
      await initializeData(); 
    } else {
      notify("Error en planilla", "error");
    }
    setIsSubmitting(false);
  };

  const handlePinSubmit = async (val: string) => {
    const al = alumnos.find(a => a.pin && String(a.pin).trim() === String(val).trim());
    if (al) {
      await processAttendance(al, 'PIN');
      setShowPinPad(false);
      setPinInput("");
    } else {
      notify("PIN Incorrecto", "error");
      setPinInput("");
    }
  };

  const handleFaceAuth = async () => {
    if (!videoRef.current || !modelsLoaded) return;
    try {
      // @ts-ignore
      const d = await faceapi.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
      if (!d) return notify("Rostro no detectado", "error");
      const labeled = alumnos.filter(al => al.descriptorFacial?.length > 0).map(al => {
        // @ts-ignore
        return new faceapi.LabeledFaceDescriptors(String(al.id).trim(), [new Float32Array(al.descriptorFacial)]);
      });
      if (labeled.length === 0) return notify("No hay rostros registrados", "error");
      // @ts-ignore
      const faceMatcher = new faceapi.FaceMatcher(labeled, 0.45);
      const match = faceMatcher.findBestMatch(d.descriptor);
      if (match.label !== 'unknown') {
        const al = alumnos.find(a => String(a.id).trim() === String(match.label).trim());
        if (al) { 
          await processAttendance(al, 'FACIAL'); 
          setShowFaceAuth(false); 
          stopCamera(); 
        }
      } else notify("No reconocido", "error");
    } catch (e) { notify("Error facial", "error"); }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) { notify("Cámara error", "error"); }
  };

  const getMonthClassDays = (curso: any) => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const result = [];
    
    let diasClase: string[] = [];
    if (Array.isArray(curso.dias)) {
      diasClase = curso.dias.map((d: string) => d.toLowerCase().trim());
    } else if (typeof curso.dias === 'string') {
      try {
        const parsed = JSON.parse(curso.dias);
        diasClase = (Array.isArray(parsed) ? parsed : [curso.dias]).map((d: string) => d.toLowerCase().trim());
      } catch(e) {
        diasClase = curso.dias.split(',').map((s: string) => s.trim().toLowerCase());
      }
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      const diaIndex = d.getDay();
      const diaNombre = DIAS_SEMANA[diaIndex === 0 ? 6 : diaIndex - 1].toLowerCase().trim();
      if (diasClase.includes(diaNombre)) {
        result.push({ fecha: getFormattedDate(d), diaNum: i, diaNombre: diaNombre.substring(0, 2) });
      }
    }
    return result;
  };

  const exportPDF = (curso: any) => {
    const classDays = getMonthClassDays(curso);
    const alumnosCurso = sortedAlumnos.filter(al => String(al.cursoId).trim() === String(curso.id).trim());
    
    const doc = new jspdf.jsPDF('l', 'mm', 'a4');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text(`TOMAUNO MODEL'S - ASISTENCIAS`, 14, 20);
    doc.setFontSize(14);
    doc.text(`Curso: ${curso.nombre} - ${curso.horario}`, 14, 30);
    doc.text(`Mes: ${new Date().toLocaleString('es-AR', { month: 'long' }).toUpperCase()} 2026`, 14, 38);

    const tableData = alumnosCurso.map(al => {
      const row = [`${al.nombre} ${al.apellido}`];
      classDays.forEach(d => {
        const isPresent = asistencias.some(as => 
          String(as.alumnoId).trim() === String(al.id).trim() && 
          String(as.fecha).trim() === String(d.fecha).trim()
        );
        row.push(isPresent ? 'P' : 'A');
      });
      return row;
    });

    const headers = [['ALUMNO', ...classDays.map(d => d.diaNum.toString())]];

    // @ts-ignore
    doc.autoTable({
      head: headers,
      body: tableData,
      startY: 45,
      theme: 'grid',
      headStyles: { fillColor: [255, 0, 0], textColor: [255, 255, 255] },
      styles: { fontSize: 8, halign: 'center' },
      columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } }
    });

    doc.save(`Asistencias_${curso.nombre.replace(/\s+/g, '_')}.pdf`);
  };

  const toggleAdmin = (active: boolean) => {
    if (active) {
      setMode('admin');
      localStorage.setItem('tomauno_admin', 'true');
    } else {
      setMode('kiosco');
      localStorage.setItem('tomauno_admin', 'false');
    }
  };

  const sortedAlumnos = useMemo(() => {
    return [...alumnos].sort((a, b) => {
      const cA = cursos.find(c => String(c.id).trim() === String(a.cursoId).trim())?.nombre || "";
      const cB = cursos.find(c => String(c.id).trim() === String(b.cursoId).trim())?.nombre || "";
      return cA.localeCompare(cB) || `${a.nombre} ${a.apellido}`.localeCompare(`${b.nombre} ${b.apellido}`);
    });
  }, [alumnos, cursos]);

  if (mode === 'admin') {
    return (
      <div className="min-h-screen bg-[#050505] text-white p-6 md:p-10 font-['Montserrat']">
        <div className="max-w-7xl mx-auto">
          <header className="flex justify-between items-center border-b border-gray-800 pb-8 mb-10">
            <div><h1 className="text-3xl font-black italic uppercase text-white">TOMA<span className="text-tomauno-red">UNO</span> <span className="text-gray-600 block text-[10px] tracking-widest font-bold uppercase">Admin Panel 2026</span></h1></div>
            <div className="flex gap-4">
              <button onClick={() => initializeData()} className="bg-gray-800 p-2 rounded-xl text-gray-400 hover:text-white transition-all"><i className={`fas fa-sync-alt ${loading ? 'animate-spin' : ''}`}></i></button>
              <button onClick={() => toggleAdmin(false)} className="bg-white text-black px-6 py-2 rounded-xl font-black uppercase text-[10px] active:scale-95 transition-all">Cerrar Sesión</button>
            </div>
          </header>

          <div className="flex gap-4 mb-10">
            <button onClick={() => { setSelectedDias([]); setShowCursoForm(true); }} className="bg-white text-black px-8 py-4 rounded-2xl font-black text-[10px] uppercase transition-all active:scale-95 shadow-xl">NUEVO CURSO</button>
            <button onClick={() => setShowAlumnoForm(true)} className="bg-tomauno-red text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase transition-all active:scale-95 shadow-xl">NUEVO ALUMNO</button>
          </div>

          <div className="grid grid-cols-1 gap-12">
            {cursos.length === 0 && !loading && <div className="text-center py-20 text-gray-600 font-bold uppercase tracking-widest">No hay cursos creados</div>}
            {cursos.map(curso => {
              const classDays = getMonthClassDays(curso);
              const alumnosCurso = sortedAlumnos.filter(al => String(al.cursoId).trim() === String(curso.id).trim());
              return (
                <div key={curso.id} className="bg-[#0f0f0f] rounded-[2.5rem] border border-gray-800 p-8 shadow-2xl relative mb-4">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-xl font-black text-white uppercase italic tracking-tighter">{curso.nombre}</h3>
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                        {new Date().toLocaleString('es-AR', { month: 'long' }).toUpperCase()} 2026 • {curso.horario}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => exportPDF(curso)} className="bg-black/40 text-gray-400 hover:text-white p-3 rounded-xl transition-all"><i className="fas fa-file-pdf"></i></button>
                      <button 
                        onClick={async () => { 
                          if(confirm(`¿Deseas eliminar el curso "${curso.nombre}" completo?`)) { 
                            setIsSubmitting(true);
                            const res = await deleteCurso(curso.id); 
                            if (res.success) {
                              notify("Curso eliminado"); 
                              initializeData();
                            } else notify("Error al eliminar", "error");
                            setIsSubmitting(false);
                          } 
                        }} 
                        className="text-gray-600 hover:text-red-500 p-3 bg-black/40 rounded-xl transition-all active:scale-90"
                      >
                        <i className="fas fa-trash-alt text-lg"></i>
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr>
                          <th className="p-4 text-[10px] text-gray-400 uppercase tracking-widest min-w-[180px]">Alumno</th>
                          {classDays.map(d => <th key={d.fecha} className="p-2 text-center text-[10px] text-gray-600 font-black">{d.diaNum}</th>)}
                          <th className="p-4 text-[10px] text-gray-400 uppercase tracking-widest text-right">Baja</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/50">
                        {alumnosCurso.map(al => (
                          <tr key={al.id} className="hover:bg-white/5 transition-colors">
                            <td className="p-4 text-sm font-bold text-gray-200">{al.nombre} {al.apellido}</td>
                            {classDays.map(d => {
                              const isPresent = asistencias.some(as => 
                                String(as.alumnoId).trim() === String(al.id).trim() && 
                                String(as.fecha).trim() === String(d.fecha).trim()
                              );
                              return (
                                <td key={d.fecha} className="p-1">
                                  <div className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center text-[10px] font-black transition-all ${isPresent ? 'bg-green-600 text-white shadow-[0_0_12px_#22c55e]' : 'bg-red-900/10 text-red-700/10'}`}>
                                    {isPresent ? 'P' : 'A'}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="p-4 text-right">
                              <button 
                                onClick={async () => {
                                  if(confirm(`¿Dar de baja a ${al.nombre} ${al.apellido}?`)) {
                                    setIsSubmitting(true);
                                    const res = await deleteAlumno(al.id);
                                    if(res.success) { notify("Alumno eliminado"); initializeData(); }
                                    else notify("Error al borrar", "error");
                                    setIsSubmitting(false);
                                  }
                                }}
                                className="text-gray-700 hover:text-red-500 transition-all"
                              >
                                <i className="fas fa-trash-alt"></i>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Alumno */}
        {showAlumnoForm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 p-4 backdrop-blur-xl">
            <div className="bg-gray-900 border border-gray-800 p-8 rounded-[2rem] w-full max-w-lg shadow-2xl">
              <h3 className="text-xl font-black italic uppercase text-tomauno-red mb-6">Nuevo Alumno</h3>
              <form onSubmit={async (e: any) => {
                e.preventDefault();
                setIsSubmitting(true);
                const f = e.target;
                const res = await saveAlumno({ id: Date.now().toString(), nombre: f.n.value, apellido: f.a.value, pin: f.p.value, cursoId: f.c.value, activo: true });
                if (res.success) { setShowAlumnoForm(false); initializeData(); notify("Alumno guardado"); }
                else notify("Error al guardar", "error");
                setIsSubmitting(false);
              }} className="space-y-4">
                <input name="n" placeholder="Nombre" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-tomauno-red" required />
                <input name="a" placeholder="Apellido" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-tomauno-red" required />
                <input name="p" placeholder="PIN de 4 dígitos" maxLength={4} className="w-full bg-black border border-gray-800 p-4 rounded-xl text-center text-white outline-none focus:border-tomauno-red" required />
                <select name="c" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none appearance-none cursor-pointer" required>
                  <option value="">Elegir Curso...</option>
                  {cursos.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShowAlumnoForm(false)} className="flex-1 py-4 bg-gray-800 rounded-xl font-bold uppercase text-[10px] text-white active:scale-95 transition-all">Cancelar</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-4 bg-tomauno-red rounded-xl font-black uppercase text-[10px] text-white active:scale-95 transition-all">{isSubmitting ? 'Guardando...' : 'Aceptar'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Curso */}
        {showCursoForm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 p-4 backdrop-blur-xl">
            <div className="bg-gray-900 border border-gray-800 p-8 rounded-[2.5rem] w-full max-sm shadow-2xl">
              <h3 className="text-xl font-black italic uppercase text-white mb-6">Nuevo Curso</h3>
              <form onSubmit={async (e: any) => {
                e.preventDefault();
                if (selectedDias.length === 0) return notify("Selecciona días", "error");
                setIsSubmitting(true);
                const f = e.target;
                const res = await saveCurso({ id: Date.now().toString(), nombre: f.n.value, horario: f.h.value, dias: selectedDias, duracionMeses: f.d.value, activo: true });
                if (res.success) { setShowCursoForm(false); initializeData(); notify("Curso creado"); }
                else notify("Error al crear", "error");
                setIsSubmitting(false);
              }} className="space-y-4">
                <input name="n" placeholder="Nombre del Curso" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-tomauno-red" required />
                <input name="h" placeholder="Horario (ej: 18 a 20hs)" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-tomauno-red" required />
                <input name="d" type="number" placeholder="Duración (meses)" className="w-full bg-black border border-gray-800 p-4 rounded-xl text-white outline-none focus:border-tomauno-red" required defaultValue={4} />
                <div className="grid grid-cols-4 gap-1">
                  {DIAS_SEMANA.map(d => (
                    <button type="button" key={d} onClick={() => setSelectedDias(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d])} className={`p-2 rounded-lg text-[9px] font-black border transition-all ${selectedDias.includes(d) ? 'bg-tomauno-red border-tomauno-red text-white' : 'bg-black border-gray-800 text-gray-500'}`}>{d.substring(0, 3)}</button>
                  ))}
                </div>
                <div className="flex flex-col gap-2 pt-4">
                  <button type="submit" disabled={isSubmitting} className="w-full py-4 bg-white text-black rounded-xl font-black uppercase text-[10px] active:scale-95 transition-all">{isSubmitting ? 'Guardando...' : 'GUARDAR CURSO'}</button>
                  <button type="button" onClick={() => setShowCursoForm(false)} className="w-full py-3 bg-gray-800 text-gray-500 rounded-xl font-bold uppercase text-[10px] active:scale-95 transition-all">CANCELAR</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 relative font-['Montserrat'] overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-tomauno-red rounded-full blur-[200px]"></div>
      </div>

      <div className="z-10 flex flex-col items-center text-center w-full max-w-4xl">
        <div className="w-24 h-24 mb-8 bg-white rounded-full flex items-center justify-center p-0 border-2 border-white shadow-[0_0_50px_rgba(255,255,255,0.1)]">
           <img src={LOGO_URL} alt="Logo" className="w-full h-full rounded-full object-cover" />
        </div>
        
        <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter uppercase leading-none text-white flex items-center gap-2">
          TOMA<span className="text-tomauno-red">UNO</span> MODEL'S
        </h1>
        <h2 className="text-lg md:text-xl font-medium tracking-wide text-gray-500 mt-2">
          Sistema de Asistencia
        </h2>

        <p className="text-gray-300 mt-20 mb-10 text-md font-medium">
          Selecciona cómo registrar tu asistencia
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          <button 
            onClick={() => { setShowFaceAuth(true); startCamera(); }} 
            className="group relative flex flex-col items-center justify-center bg-[#c1272d] p-12 rounded-[2rem] shadow-[0_20px_60px_rgba(193,39,45,0.25)] hover:scale-105 hover:brightness-110 active:scale-95 transition-all"
          >
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <i className="fas fa-face-viewfinder text-3xl text-white"></i>
            </div>
            <span className="text-xl font-black uppercase text-white mb-1 italic tracking-tighter">Reconocimiento Facial</span>
            <span className="text-xs font-medium text-white/80">Rápido y seguro</span>
          </button>

          <button 
            onClick={() => setShowPinPad(true)} 
            className="group relative flex flex-col items-center justify-center bg-[#1e293b] p-12 rounded-[2rem] shadow-2xl hover:scale-105 hover:bg-[#2d3748] active:scale-95 transition-all border border-white/5"
          >
            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <i className="fas fa-keyboard text-3xl text-white"></i>
            </div>
            <span className="text-xl font-black uppercase text-white mb-1 italic tracking-tighter">Ingresar con PIN</span>
            <span className="text-xs font-medium text-gray-400">Usa tu código de 4 dígitos</span>
          </button>
        </div>
      </div>

      <footer className="absolute bottom-8 w-full text-center z-10">
        <p className="text-[10px] text-gray-700 font-bold uppercase tracking-widest">
          Realizado por <span onClick={() => setShowAdminAuth(true)} className="cursor-pointer hover:text-gray-500 transition-colors">Javier Móttola ®</span>
        </p>
      </footer>

      {showPinPad && (
        <div className="fixed inset-0 z-[100] bg-black/98 flex items-center justify-center p-4 backdrop-blur-xl">
          <div className="w-full max-w-xs text-center">
            <h2 className="text-xl font-black mb-10 text-tomauno-red italic uppercase tracking-tighter">Pin de Acceso</h2>
            <div className="flex justify-center gap-4 mb-10">
              {[0,1,2,3].map(i => <div key={i} className={`w-4 h-4 rounded-full border-2 border-red-600 transition-all ${pinInput.length > i ? 'bg-red-600 shadow-[0_0_12px_#ff0000]' : ''}`}></div>)}
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[1,2,3,4,5,6,7,8,9, 'X', 0, '←'].map(key => (
                <button key={key.toString()} 
                  onClick={() => {
                    if(key === 'X') { setShowPinPad(false); setPinInput(""); }
                    else if(key === '←') setPinInput(p => p.slice(0,-1));
                    else if(pinInput.length < 4) { setActiveKey(key.toString()); setTimeout(()=>setActiveKey(null),150); setPinInput(p => p+key); }
                  }} 
                  className={`h-16 rounded-2xl text-2xl font-bold transition-all ${activeKey === key.toString() ? 'bg-tomauno-red scale-110 shadow-[0_0_15px_#ff0000] text-white' : 'bg-gray-900 text-gray-400 active:scale-95 hover:bg-gray-800'}`}>{key}</button>
              ))}
            </div>
            <button onClick={() => handlePinSubmit(pinInput)} disabled={pinInput.length < 4 || isSubmitting} className="w-full mt-10 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest active:scale-95 disabled:opacity-20 transition-all shadow-2xl">
              {isSubmitting ? 'PROCESANDO...' : 'ACEPTAR'}
            </button>
          </div>
        </div>
      )}

      {showFaceAuth && (
        <div className="fixed inset-0 z-[120] bg-black flex flex-col items-center justify-center p-6 backdrop-blur-3xl">
          <h2 className="text-3xl font-black mb-12 text-tomauno-red italic uppercase animate-pulse tracking-tighter">Escaneo Facial</h2>
          <div className="relative w-full max-w-md aspect-square rounded-[4rem] overflow-hidden border-4 border-tomauno-red/40 shadow-[0_0_80px_rgba(255,0,0,0.3)] bg-gray-900">
            <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
            <div className="absolute top-1/2 left-0 w-full h-[2px] bg-tomauno-red shadow-[0_0_20px_#ff0000] animate-[scan_3s_infinite]"></div>
          </div>
          <div className="mt-12 flex gap-6">
            <button onClick={() => { stopCamera(); setShowFaceAuth(false); }} className="px-10 py-4 border-2 border-gray-800 rounded-full font-bold text-gray-500 uppercase hover:text-white transition-all active:scale-95">Cancelar</button>
            <button onClick={handleFaceAuth} disabled={isSubmitting} className="px-12 py-4 bg-tomauno-red rounded-full font-black uppercase tracking-widest shadow-lg shadow-red-900/50 text-white hover:brightness-110 transition-all active:scale-95">
              {isSubmitting ? 'PROCESANDO...' : 'RECONOCER'}
            </button>
          </div>
        </div>
      )}

      {showAdminAuth && (
        <div className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center backdrop-blur-md p-4">
          <div className="bg-gray-900 border border-gray-800 p-8 rounded-[2rem] w-full max-w-[280px] text-center shadow-2xl">
            <h3 className="text-gray-600 font-bold uppercase text-[9px] mb-6 tracking-[0.5em] italic">ADMIN ACCESS</h3>
            <input 
              type="password" 
              autoFocus 
              value={adminPassInput} 
              onChange={(e) => setAdminPassInput(e.target.value)} 
              className="w-full bg-black border border-gray-800 p-4 rounded-xl text-center text-2xl mb-6 focus:border-tomauno-red outline-none text-white tracking-[0.3em] font-mono" 
              onKeyDown={(e:any) => { if (e.key === 'Enter') { if(adminPassInput === ADMIN_PASS) { toggleAdmin(true); setShowAdminAuth(false); setAdminPassInput(""); } else notify("Clave incorrecta", "error"); } }} 
            />
            <div className="flex gap-3">
               <button onClick={() => { setShowAdminAuth(false); setAdminPassInput(""); }} className="flex-1 py-3 bg-gray-800 text-gray-500 rounded-xl font-bold uppercase text-[9px] tracking-widest hover:text-white">Cerrar</button>
               <button onClick={() => { if (adminPassInput === ADMIN_PASS) { toggleAdmin(true); setShowAdminAuth(false); setAdminPassInput(""); } else notify("Clave incorrecta", "error"); }} className="flex-1 bg-white text-black rounded-xl font-black uppercase text-[9px] tracking-widest hover:bg-gray-200 transition-all active:scale-95">ACCEDER</button>
            </div>
          </div>
        </div>
      )}

      {status.text && (
        <div className={`fixed bottom-10 z-[300] px-10 py-5 rounded-full font-black uppercase shadow-2xl border-2 animate-bounce flex items-center gap-3 ${status.type === 'success' ? 'bg-green-600 border-green-400 text-white' : 'bg-red-600 border-red-400 text-white'}`}>
          <i className={`fas ${status.type === 'success' ? 'fa-check-circle' : 'fa-triangle-exclamation'}`}></i>
          {status.text}
        </div>
      )}
    </div>
  );
};

export default App;
