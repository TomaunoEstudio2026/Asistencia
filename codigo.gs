
/** 
 * TOMAUNO MODEL'S - Backend Final 2026
 */

const SPREADSHEET_ID = '1T9pdM8CpuWiT1WyJOdOqDpVt0CAYm5LqaS7TOa31MdM';

const HEADERS = {
  'Alumnos': ['id', 'nombre', 'apellido', 'cursoId', 'pin', 'descriptorFacial', 'fechaRegistro', 'activo'],
  'Cursos': ['id', 'nombre', 'horario', 'duracionMeses', 'dias', 'activo'],
  'Asistencias': ['id', 'alumnoId', 'nombreCompleto', 'cursoId', 'cursoNombre', 'fecha', 'hora', 'metodo', 'presente']
};

function doGet(e) {
  const action = e.parameter.action;
  try {
    if (action === 'getAlumnos') return jsonResponse(getData('Alumnos'));
    if (action === 'getCursos') return jsonResponse(getData('Cursos'));
    if (action === 'getAsistencias') return jsonResponse(getData('Asistencias'));
    return jsonResponse({ error: 'Accion invalida' });
  } catch(err) { 
    return jsonResponse({ error: err.toString() }); 
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const data = JSON.parse(e.postData.contents);
    let result;
    
    if (data.action === 'saveAlumno') result = saveAlumno(data.alumno);
    else if (data.action === 'saveCurso') result = saveCurso(data.curso);
    else if (data.action === 'registrarAsistencia') result = registrarAsistencia(data.asistencia);
    else if (data.action === 'deleteAlumno') result = deleteAlumno(data.id);
    else if (data.action === 'deleteCurso') result = deleteCurso(data.id);
    else result = { success: false, error: 'Accion no reconocida' };
    
    SpreadsheetApp.flush();
    return jsonResponse(result);
  } catch(err) { 
    return jsonResponse({ success: false, error: err.toString() }); 
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(HEADERS[name]);
  }
  return sheet;
}

function getData(sheetName) {
  const sheet = getOrCreateSheet(sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  
  const headers = values[0].map(h => h.toString().toLowerCase().trim());
  
  return values.slice(1)
    .filter(row => row[0] !== "" && row[0] !== null)
    .map(row => {
      let obj = {};
      headers.forEach((h, i) => {
        let val = row[i];
        // Mapeo ultra-preciso para el frontend
        if (h === 'id') obj['id'] = val.toString().trim();
        else if (h === 'alumnoid') obj['alumnoId'] = val.toString().trim();
        else if (h === 'cursoid') obj['cursoId'] = val.toString().trim();
        else if (h === 'dias') {
          try { obj['dias'] = JSON.parse(val); } catch(e) { obj['dias'] = val.toString().split(',').map(s => s.trim()); }
        }
        else if (h === 'descriptorfacial') {
          try { obj['descriptorFacial'] = JSON.parse(val); } catch(e) { obj['descriptorFacial'] = []; }
        }
        else if (val instanceof Date) {
          if (val.getFullYear() < 1920) obj[h] = Utilities.formatDate(val, "GMT-3", "HH:mm");
          else obj[h] = Utilities.formatDate(val, "GMT-3", "dd/MM/yyyy");
        }
        else {
          obj[h] = val;
        }
      });
      return obj;
    });
}

function registrarAsistencia(as) {
  const sheet = getOrCreateSheet('Asistencias');
  const row = [as.id.toString(), as.alumnoId.toString(), as.nombreCompleto, as.cursoId.toString(), as.cursoNombre, as.fecha, as.hora, as.metodo, "TRUE"];
  sheet.appendRow(row);
  sheet.getRange(sheet.getLastRow(), 1, 1, row.length).setNumberFormat("@");
  return { success: true };
}

function deleteCurso(id) {
  const sheet = getOrCreateSheet('Cursos');
  const values = sheet.getDataRange().getValues();
  const idStr = id.toString().trim();
  let found = false;
  for (let i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === idStr) {
      sheet.deleteRow(i + 1);
      found = true;
    }
  }
  return { success: found };
}

function deleteAlumno(id) {
  const sheet = getOrCreateSheet('Alumnos');
  const values = sheet.getDataRange().getValues();
  const idStr = id.toString().trim();
  let found = false;
  for (let i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === idStr) {
      sheet.deleteRow(i + 1);
      found = true;
    }
  }
  return { success: found };
}

function saveCurso(c) {
  const sheet = getOrCreateSheet('Cursos');
  const row = [c.id.toString(), c.nombre, c.horario, c.duracionMeses, JSON.stringify(c.dias), true];
  sheet.appendRow(row);
  sheet.getRange(sheet.getLastRow(), 1, 1, row.length).setNumberFormat("@");
  return { success: true };
}

function saveAlumno(al) {
  const sheet = getOrCreateSheet('Alumnos');
  const values = sheet.getDataRange().getValues();
  const idStr = al.id.toString().trim();
  let rowIdx = -1;
  for (let i = 1; i < values.length; i++) {
    if (values[i][0].toString().trim() === idStr) { rowIdx = i + 1; break; }
  }
  const rowData = [idStr, al.nombre, al.apellido, al.cursoId.toString(), al.pin, al.descriptorFacial ? JSON.stringify(al.descriptorFacial) : '', Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy"), true];
  if (rowIdx > 0) sheet.getRange(rowIdx, 1, 1, rowData.length).setValues([rowData]);
  else sheet.appendRow(rowData);
  sheet.getRange(sheet.getLastRow(), 1, 1, rowData.length).setNumberFormat("@");
  return { success: true };
}
