// UC-001: marco compartido del inicio de sesión y el registro (antes estaba en login-screen).
import type { ReactNode } from "react";
import logo from "../../../../assets/logoV1.png";
import ulvLogo from "../../../../assets/ULV-logo-gold.png";
import { Card } from "../../shared/components/card";
import "./login-screen.css";

export function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="login">
            <div className="login-content">
                {/* Logos a la izquierda del formulario, cada uno con un fondo suave:
                    claro para Salud ULV y oscuro para que resalte el dorado. */}
                <div className="login-brands">
                    <div className="login-brand">
                        <img src={logo} alt="Salud Institucional, Universidad Linda Vista" />
                    </div>
                    <div className="login-brand login-brand-ulv">
                        <img src={ulvLogo} alt="Universidad Linda Vista" />
                    </div>
                </div>

                <Card>{children}</Card>
            </div>
        </main>
    );
}
