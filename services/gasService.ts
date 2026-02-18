
const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwd9hgYYXhAoTL-Dc7NEH5nDsq_huWMvLE-6DLfRAt0mdFqye3fMbnrT1AeSV3ERviP/exec';

export const fetchFromSheet = async (params: Record<string, string>) => {
  try {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(`${GAS_WEB_APP_URL}?${query}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Error de red al leer");
    return await response.json();
  } catch (error) {
    console.error("Error leyendo de Sheets:", error);
    return [];
  }
};

export const sendToSheet = async (data: any) => {
  try {
    const response = await fetch(GAS_WEB_APP_URL, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    
    if (!response.ok) throw new Error("El servidor de Google respondió con error");
    
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Error crítico de escritura:", error);
    // Ya no devolvemos success: true por defecto. Devolvemos el error real.
    return { success: false, message: error instanceof Error ? error.message : "Error desconocido" };
  }
};

export const getAlumnos = () => fetchFromSheet({ action: "getAlumnos" });
export const getCursos = () => fetchFromSheet({ action: "getCursos" });
export const getAsistencias = () => fetchFromSheet({ action: "getAsistencias" });
export const saveAlumno = (alumno: any) => sendToSheet({ action: "saveAlumno", alumno });
export const saveCurso = (curso: any) => sendToSheet({ action: "saveCurso", curso });
export const registrarAsistencia = (asistencia: any) => sendToSheet({ action: "registrarAsistencia", asistencia });
export const deleteAlumno = (id: string) => sendToSheet({ action: "deleteAlumno", id });
export const deleteCurso = (id: string) => sendToSheet({ action: "deleteCurso", id });
