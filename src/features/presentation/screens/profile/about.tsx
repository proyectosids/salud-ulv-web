// Perfil: "Acerca de", con el texto de la app (about_page.dart). Los créditos no se
// muestran: en la app todavía no tienen nombres.
import { Modal } from "../../shared/components/modal";

export function About({ onClose }: { onClose: () => void }) {
    return (
        <Modal title="Acerca de Salud ULV" onClose={onClose}>
            <div className="about">
                <p>Tu actividad y tu salud, en un solo lugar.</p>

                <h3>Universidad Linda Vista</h3>
                <p>
                    La Universidad Linda Vista (ULV) es una institución confesional ubicada en Pueblo Nuevo
                    Solistahuacán, Chiapas.
                </p>

                <h3>Una universidad que promueve la salud</h3>
                <p>
                    Formamos parte de la Red Mexicana de Universidades Promotoras de la Salud (RMUPS), que reúne a
                    instituciones de educación superior públicas y privadas dedicadas a la promoción de la salud.
                </p>
                <p>
                    Desde ahí, el departamento de Salud ULV impulsa la actividad física de su comunidad con el
                    programa «ULV en Acción».
                </p>

                <h3>Muévete y conoce cómo estás</h3>
                <p>
                    Salud ULV fue desarrollada en la Escuela de Ingeniería en Desarrollo de Software (IDS) para
                    acompañar tu proceso.
                </p>
                <ul>
                    <li><strong>Registra tu actividad:</strong> caminata, running y ciclismo.</li>
                    <li><strong>Evalúa tus medidas:</strong> peso, estatura, IMC, índice cintura-cadera y más.</li>
                    <li><strong>Entiende tus resultados:</strong> ve si están por debajo o por encima de la referencia validada.</li>
                </ul>
                <p>
                    Las evaluaciones físicas las realizan profesionales de Salud ULV y Nutrición ULV con equipo
                    especializado.
                </p>

                <h3>Nuestra comunidad</h3>
                <p>Empleados y estudiantes de la ULV con seguimiento oficial del departamento de Salud Institucional.</p>
            </div>
        </Modal>
    );
}
