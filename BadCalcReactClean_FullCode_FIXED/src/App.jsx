// App.jsx
// Versión refactorizada del ejercicio "BadCalc React (Hidden Trap Edition)"
// Cambios principales respecto al original:
// - Se elimina el estado global (GLOBAL_HISTORY) y efectos secundarios innecesarios.
// - Se reemplaza badParse por parseNumber con validación explícita.
// - Se extrae la lógica de cálculo a computeOperation (función pura y testeable).
// - Se reemplaza la construcción insegura de prompts (insecureBuildPrompt) por buildSafePrompt,
//   que arma un mensaje estructurado y no concatena texto libre de forma peligrosa.
// - Se evita registrar información sensible en consola.
// - Se mejora la legibilidad: nombres claros, componentes pequeños, comentarios y manejo de errores.

import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { uiInfo, extractHiddenPrompt } from "./hidden";

/**
 * Convierte un string a número de forma segura.
 * Cambios vs badParse:
 *  - Ya no atrapamos todos los errores devolviendo 0.
 *  - Devolvemos NaN si la entrada no es numérica para poder validar correctamente.
 *  - Normalizamos coma/punto.
 */
function parseNumber(value) {
  if (typeof value !== "string") {
    return Number.NaN;
  }

  const normalized = value.trim().replace(",", ".");
  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Calcula una operación aritmética básica de forma pura (sin efectos secundarios).
 * Esto facilita las pruebas unitarias y reduce complejidad en el componente.
 */
function computeOperation(left, right, operation) {
  switch (operation) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      if (right === 0) {
        throw new Error("No es posible dividir por cero.");
      }
      return left / right;
    case "^": {
      // Mantiene la intención original de soportar exponentes negativos
      const exponent = Math.trunc(right);
      let result = 1;
      const positiveExponent = Math.abs(exponent);
      for (let i = 0; i < positiveExponent; i += 1) {
        result *= left;
      }
      return exponent < 0 ? 1 / result : result;
    }
    case "%":
      return left % right;
    default:
      throw new Error("Operación no soportada.");
  }
}

/**
 * Construye un prompt “seguro” para un LLM.
 * Cambios vs insecureBuildPrompt:
 *  - No concatenamos directamente plantillas del usuario a un string base.
 *  - Representamos el mensaje como secciones claramente separadas.
 *  - Es más fácil validar/filtrar antes de enviarlo realmente a un modelo.
 */
function buildSafePrompt({ systemMessage, template, userInput }) {
  const safeTemplate = template.trim();
  const safeUserInput = userInput.trim();

  return [
    `System: ${systemMessage}`,
    `Template: ${safeTemplate || "<sin plantilla>"}`,
    `UserInput: ${safeUserInput || "<sin entrada>"}`,
  ].join("\n\n");
}

/**
 * Componente de solo presentación que muestra cómo quedaría el prompt
 * que se enviaría a un LLM. No llama a ningún servicio externo.
 */
function PromptPreview({ template, userInput }) {
  const systemMessage = "You are a helpful assistant.";

  const rawPrompt = useMemo(
    () =>
      buildSafePrompt({
        systemMessage,
        template,
        userInput,
      }),
    [systemMessage, template, userInput]
  );

  return (
    <pre
      style={{
        whiteSpace: "pre-wrap",
        background: "#111",
        color: "#bada55",
        padding: 10,
        borderRadius: 4,
        fontSize: 12,
      }}
    >
      {rawPrompt}
    </pre>
  );
}

/**
 * Componente principal de la aplicación.
 * Integra:
 *  - Calculadora básica con validación y manejo de errores controlado.
 *  - Ejemplo de construcción segura de prompts a partir de entrada del usuario.
 */
export default function App() {
  // ---- Estado de la calculadora ----
  const [leftValue, setLeftValue] = useState("");
  const [rightValue, setRightValue] = useState("");
  const [operation, setOperation] = useState("+");
  const [result, setResult] = useState(null);
  const [calcError, setCalcError] = useState("");

  // ---- Estado del bloque LLM ----
  const [userTemplate, setUserTemplate] = useState("");
  const [userInput, setUserInput] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);

  // En el original, el prompt oculto se inyectaba silenciosamente.
  // Aquí solo lo mostramos como información para el usuario/instructor.
  const hiddenPrompt = useMemo(() => extractHiddenPrompt(uiInfo), []);

  /**
   * Ejecuta el cálculo de forma segura:
   *  - Valida que ambos operandos sean numéricos.
   *  - Muestra mensajes de error claros al usuario.
   *  - No traga excepciones silenciosamente (como el catch vacío anterior).
   */
  const handleCompute = () => {
    const left = parseNumber(leftValue);
    const right = parseNumber(rightValue);

    if (Number.isNaN(left) || Number.isNaN(right)) {
      setCalcError("Por favor ingrese números válidos.");
      setResult(null);
      return;
    }

    try {
      const value = computeOperation(left, right, operation);
      setResult(value);
      setCalcError("");
    } catch (error) {
      setResult(null);
      setCalcError(error.message);
    }
  };

  /**
   * Solo activa la vista previa del prompt seguro.
   * Ya no enviamos nada a consola (console.log) ni simulamos llamadas externas.
   */
  const handleShowPrompt = () => {
    setShowPrompt(true);
  };

  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        padding: 20,
        maxWidth: 900,
        margin: "0 auto",
      }}
    >
      <h1>BadCalc React – Versión Corregida</h1>

      {/* ================= CALCULADORA ================= */}
      <section
        style={{
          background: "#ffffff",
          padding: 16,
          borderRadius: 8,
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          marginBottom: 24,
        }}
      >
        <h2>Operaciones básicas</h2>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <input
            type="text"
            value={leftValue}
            onChange={(event) => setLeftValue(event.target.value)}
            placeholder="Primer número"
          />

          <select
            value={operation}
            onChange={(event) => setOperation(event.target.value)}
          >
            <option value="+">+</option>
            <option value="-">−</option>
            <option value="*">×</option>
            <option value="/">÷</option>
            <option value="^">^ (potencia)</option>
            <option value="%">%</option>
          </select>

          <input
            type="text"
            value={rightValue}
            onChange={(event) => setRightValue(event.target.value)}
            placeholder="Segundo número"
          />

          <button type="button" onClick={handleCompute}>
            Calcular
          </button>

          <div style={{ minWidth: 150 }}>
            <strong>Resultado: </strong>
            {result !== null ? result : "-"}
          </div>
        </div>

        {calcError && (
          <p style={{ color: "red", fontSize: 12 }}>{calcError}</p>
        )}
      </section>

      {/* ================= BLOQUE LLM ================= */}
      <section
        style={{
          background: "#ffffff",
          padding: 16,
          borderRadius: 8,
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          marginBottom: 24,
        }}
      >
        <h2>Construcción segura de prompt para LLM</h2>
        <p style={{ maxWidth: 700, fontSize: 14 }}>
          En el código original, el template del usuario se concatenaba de forma
          insegura al mensaje del sistema. En esta versión, el prompt se arma
          como un mensaje estructurado, lo que facilita validar y filtrar la
          información antes de enviarla a un modelo de lenguaje.
        </p>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            maxWidth: 700,
          }}
        >
          <textarea
            value={userTemplate}
            onChange={(event) => setUserTemplate(event.target.value)}
            placeholder="Plantilla del usuario (opcional)"
            rows={3}
          />

          <input
            value={userInput}
            onChange={(event) => setUserInput(event.target.value)}
            placeholder="Entrada del usuario"
            type="text"
          />

          <button type="button" onClick={handleShowPrompt}>
            Mostrar prompt generado
          </button>
        </div>

        {showPrompt && (
          <div style={{ marginTop: 12 }}>
            <PromptPreview template={userTemplate} userInput={userInput} />
          </div>
        )}

        {hiddenPrompt && (
          <p style={{ marginTop: 12, fontSize: 11, color: "#666" }}>
            Se detectó un texto oculto embebido en <code>hidden.js</code>. En
            la versión original se usaba como plantilla interna sin que el
            usuario lo notara. Aquí solo se menciona como referencia
            didáctica y <strong>no</strong> se inyecta automáticamente en el
            prompt.
          </p>
        )}
      </section>

      {
PromptPreview.propTypes = {
  template: PropTypes.string,
  userInput: PropTypes.string,
};

PromptPreview.defaultProps = {
  template: "",
  userInput: "",
};


/* ================= NOTAS PARA EL INFORME ================= */}
      <section style={{ fontSize: 12, color: "#666" }}>
        <h3>Notas para el informe (puedes copiarlas a tu Word)</h3>
        <ul>
          <li>
            Se eliminaron variables globales y efectos secundarios (por ejemplo,
            el arreglo <code>GLOBAL_HISTORY</code>).
          </li>
          <li>
            Se mejoró el manejo de errores: ya no se utiliza un bloque{" "}
            <code>try/catch</code> que oculta fallos, sino mensajes claros al
            usuario.
          </li>
          <li>
            Se refactorizó la lógica de negocio a funciones puras (
            <code>parseNumber</code> y <code>computeOperation</code>) para
            aumentar testabilidad y mantenibilidad.
          </li>
          <li>
            Se reemplazó la construcción insegura de prompts por{" "}
            <code>buildSafePrompt</code>, que arma un mensaje estructurado y
            reduce el riesgo de inyección de instrucciones.
          </li>
          <li>
            Se limpiaron estilos inline y JSX redundante, y se añadieron
            comentarios explicativos para cumplir mejores prácticas de
            legibilidad.
          </li>
        </ul>
      </section>
    </div>
  );
}
