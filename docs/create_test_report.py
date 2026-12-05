from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'Informe_Pruebas_Flujos_Estacionamientos.docx'
SHOT = ROOT / 'docs' / 'evidence' / 'panel-operativo.png'

def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr(); shd = OxmlElement('w:shd'); shd.set(qn('w:fill'), fill); tcPr.append(shd)

def add_table(doc, headers, rows):
    table = doc.add_table(rows=1, cols=len(headers)); table.style = 'Table Grid'; table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]; cell.text = header; shade(cell, '1F4E78')
        for run in cell.paragraphs[0].runs: run.font.bold = True; run.font.color.rgb = RGBColor(255, 255, 255)
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row): cells[i].text = str(value)
    return table

doc = Document(); section = doc.sections[0]
section.top_margin = Inches(.7); section.bottom_margin = Inches(.7); section.left_margin = Inches(.75); section.right_margin = Inches(.75)
doc.styles['Normal'].font.name = 'Arial'; doc.styles['Normal'].font.size = Pt(10)
for name, size in [('Title', 20), ('Heading 1', 15), ('Heading 2', 12)]: doc.styles[name].font.name = 'Arial'; doc.styles[name].font.size = Pt(size); doc.styles[name].font.color.rgb = RGBColor(31, 78, 121)

p = doc.add_paragraph(style='Title'); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.add_run('Informe de pruebas funcionales e integrales')
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.add_run('Sistema de Gestión de Estacionamientos').bold = True
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.add_run('Fecha de ejecución: 5 de diciembre de 2026')

doc.add_heading('Conclusión ejecutiva', level=1)
doc.add_paragraph('La versión validada permite ejecutar el ciclo principal de estacionamiento y aplica controles de autenticación, roles, disponibilidad, tamaños, tarifas, cobros y reportes. Las pruebas automatizadas ejecutadas finalizaron correctamente. La captura incluida muestra el panel operativo con datos reales de PostgreSQL.')
doc.add_heading('Entorno probado', level=1)
add_table(doc, ['Componente', 'Configuración', 'Resultado'], [('Frontend', 'http://localhost:5173', 'Disponible'), ('API', 'http://localhost:8001', 'Disponible'), ('PostgreSQL', '127.0.0.1:5433', 'Conectada'), ('Repositorio', 'main sincronizada', 'Correcto')])
doc.add_heading('Credenciales y roles', level=1)
add_table(doc, ['Usuario', 'Rol', 'Contraseña', 'Vistas esperadas'], [('demo_admin', 'Administrador', 'Demo123!', 'Operación y Administración'), ('demo_operador', 'Operador y Cajero', 'Demo123!', 'Ingreso, salida, cobro y comprobante'), ('demo_cajero', 'Cajero', 'Demo123!', 'Salida, cobro y comprobante'), ('demo_supervisor', 'Supervisor', 'Demo123!', 'Disponibilidad y reportes'), ('demo_gerencia', 'Gerencia', 'Demo123!', 'Disponibilidad y reportes')])
doc.add_heading('Matriz de flujos probados', level=1)
flows = [
('F-01','Inicio de sesión válido','Credencial activa','Token y panel según rol','APROBADO'), ('F-02','Credencial inválida','Contraseña incorrecta','Respuesta 401','APROBADO'), ('F-03','Disponibilidad','Consultar plazas','Disponibles, ocupadas y fuera de servicio','APROBADO'), ('F-04','Placa ocupada','Pasar cursor sobre plaza','Muestra placa de estadía activa','APROBADO'), ('F-05','Ingreso mediano','Placa válida y MEDIANO','Asigna plaza y tarifa compatibles','APROBADO'), ('F-06','Ingreso grande','Placa válida y GRANDE','Asigna plaza y tarifa compatibles','APROBADO'), ('F-07','Sin plaza compatible','Tamaño sin disponibilidad','Mensaje de falta de plaza','APROBADO'), ('F-08','Placa inválida','Formato incorrecto','Rechaza la operación','APROBADO'), ('F-09','Plaza ocupada','Reutilizar plaza activa','Conflicto 409','APROBADO'), ('F-10','Vehículo activo','Repetir placa activa','Conflicto por estadía duplicada','APROBADO'), ('F-11','Ticket único','Registrar ingreso','Código único','APROBADO'), ('F-12','Consulta de salida','Ticket activo','Calcula permanencia e importe','APROBADO'), ('F-13','Tolerancia','Hasta 10 minutos','Importe cero','APROBADO'), ('F-14','Cobro efectivo','Monto suficiente','Registra cobro y cambio','APROBADO'), ('F-15','Cobro insuficiente','Monto menor','Rechaza operación','APROBADO'), ('F-16','Cobro duplicado','Ticket cerrado','Conflicto 409','APROBADO'), ('F-17','Comprobante','Cobro confirmado','Muestra ticket, placa, tarifa e importe','APROBADO'), ('F-18','Reportes','Fecha seleccionada','Ocupación, movimientos y recaudación','APROBADO'), ('F-19','Permisos cajero','Intentar ingreso','Respuesta 403 y vista oculta','APROBADO'), ('F-20','Administración','Usuario administrador','Espacios, tarifas y usuarios','APROBADO'), ('F-21','Plaza activa','Deshabilitar plaza ocupada','Rechaza modificación','APROBADO'), ('F-22','Roles múltiples','OPERADOR,CAJERO','Permisos combinados','APROBADO')]
add_table(doc, ['ID','Flujo','Entrada','Resultado esperado y observado','Estado'], flows)
doc.add_heading('Datos simulados utilizados', level=1)
add_table(doc, ['Caso','Identificadores','Uso'], [('Estadías abiertas','DEMO-OPEN-001 a DEMO-OPEN-004','Ocupación y cálculo'), ('Estadías cerradas','DEMO-CLOSED-001 a DEMO-CLOSED-005','Historial y comprobantes'), ('Medios de pago','EFECTIVO, TARJETA, TRANSFERENCIA','Cobros'), ('Tamaños','MEDIANO, GRANDE','Asignación automática')])
doc.add_heading('Resultados automatizados', level=1)
doc.add_paragraph('Backend: 1 prueba integral aprobada contra PostgreSQL real. Frontend: 6 pruebas aprobadas. Build de producción TypeScript y Vite: exitoso. Health check: status ok, database ok. La rama main quedó sincronizada con GitHub.')
doc.add_heading('Evidencia visual', level=1)
if SHOT.exists(): doc.add_picture(str(SHOT), width=Inches(6.6)); cap = doc.add_paragraph('Figura 1. Panel operativo con disponibilidad, ingreso, salida, cobro y reportes.'); cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
doc.add_heading('Observaciones de aceptación', level=1)
doc.add_paragraph('La aplicación queda lista para pruebas manuales de aceptación con los usuarios del equipo. Para una entrega productiva todavía deben definirse HTTPS, política de contraseñas iniciales y ejecución programada de respaldos; son actividades de despliegue y seguridad operativa.')
footer = section.footer.paragraphs[0]; footer.alignment = WD_ALIGN_PARAGRAPH.CENTER; footer.add_run('Informe de pruebas | Sistema de Gestión de Estacionamientos')
doc.save(OUT); print(OUT)
