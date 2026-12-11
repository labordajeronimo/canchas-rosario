import { Link } from "react-router-dom";

/** Política de privacidad (requerida por Google para el inicio de sesión con OAuth). */
export default function Privacidad() {
  return (
    <article className="narrow legal">
      <Link to="/" className="back">Volver al inicio</Link>
      <h1>Política de privacidad</h1>
      <p className="lede">Canchas Rosario es un proyecto académico de la materia Metodologías y Desarrollos Web (UAI). Esta página explica qué datos guarda la aplicación y para qué.</p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li><strong>Cuenta:</strong> nombre, email y, si te registrás con email, tu contraseña cifrada. Si entrás con Google o GitHub, recibimos tu nombre, email y foto de perfil; nunca tu contraseña.</li>
        <li><strong>Sesiones:</strong> fecha de inicio y vencimiento, dirección IP y navegador, para mantener la sesión iniciada y que un administrador pueda cerrar sesiones abiertas.</li>
        <li><strong>Asistente:</strong> las preguntas que le hacés se envían a Google Gemini para generar la respuesta. No se guardan en nuestra base de datos.</li>
      </ul>

      <h2>Para qué los usamos</h2>
      <p>Solo para que puedas iniciar sesión y usar la aplicación. No vendemos ni compartimos tus datos con terceros, ni los usamos con fines publicitarios.</p>

      <h2>Dónde se guardan</h2>
      <p>En una base de datos de MongoDB Atlas. Las fotos de canchas y clubes se guardan en Cloudflare R2.</p>

      <h2>Cómo borrar tus datos</h2>
      <p>Podés pedir que eliminemos tu cuenta escribiendo a <a href="mailto:labordajeronimo1@gmail.com">labordajeronimo1@gmail.com</a>.</p>
    </article>
  );
}
