const horarios = [
  { id: "LUN09", dia: "Lunes", hora: "09:00 a 10:00" },
  { id: "LUN11", dia: "Lunes", hora: "11:00 a 12:00" },
  { id: "MAR14", dia: "Martes", hora: "14:00 a 15:00" }
];
const clave = "reservalab-reservas-v1";
const porId = (id) => document.getElementById(id);
const pantallas = [...document.querySelectorAll(".view")];
const formulario = document.querySelector("form");
let seleccionado;
let confirmada;
let reservasTemporales = {};
let modoTemporal = false;

function leerReservas() {
  if (modoTemporal) return reservasTemporales;
  try {
    const datos = JSON.parse(localStorage.getItem(clave)) || {};
    return Object.fromEntries(horarios.filter(({id}) => typeof datos[id] === "string" && datos[id]).map(({id}) => [id, datos[id]]));
  } catch {
    return {};
  }
}

function guardarReservas(reservas) {
  try {
    localStorage.setItem(clave, JSON.stringify(reservas));
  } catch {
    modoTemporal = true;
    reservasTemporales = reservas;
  }
}

function tarjeta(titulo, detalle, accion, manejar, principal = false) {
  const elemento = document.createElement("article");
  elemento.className = "card";
  const encabezado = document.createElement("h2");
  encabezado.textContent = titulo;
  const texto = document.createElement("p");
  texto.textContent = detalle;
  elemento.append(encabezado, texto);
  if (accion) {
    const boton = document.createElement("button");
    boton.textContent = accion;
    if (principal) boton.className = "primary";
    boton.addEventListener("click", manejar);
    elemento.append(boton);
  }
  return elemento;
}

function mostrar(pagina = location.hash.slice(1) || "inicio") {
  const reservas = leerReservas();
  if (pagina === "formulario" && (!seleccionado || reservas[seleccionado.id])) pagina = "turnos";
  if (pagina === "confirmacion" && !confirmada) pagina = "reservas";
  if (!pantallas.some((pantalla) => pantalla.id === pagina)) pagina = "inicio";
  if (location.hash !== "#" + pagina) history.replaceState(null, "", "#" + pagina);
  pantallas.forEach((pantalla) => { pantalla.hidden = pantalla.id !== pagina; });

  const libres = horarios.filter(({id}) => !reservas[id]);
  porId("proximo").textContent = libres[0]?.dia || "Sin turnos libres";
  porId("detalle-proximo").textContent = libres[0]?.hora || "Revisa tus reservas.";
  porId("lista").replaceChildren(...horarios.map((horario) => tarjeta(
    horario.dia, horario.hora, reservas[horario.id] ? "" : "Reservar",
    () => {
      seleccionado = horario;
      formulario.reset();
      porId("error").textContent = "";
      location.hash = "formulario";
    }, true
  )));
  [...porId("lista").children].forEach((elemento, indice) => {
    if (reservas[horarios[indice].id]) elemento.lastElementChild.textContent += " · Ocupado";
  });
  if (seleccionado) porId("turno").textContent = seleccionado.dia + " · " + seleccionado.hora;
  if (confirmada) porId("comprobante").textContent = confirmada;
  const guardadas = horarios.filter(({id}) => reservas[id]);
  porId("guardadas").replaceChildren(...guardadas.map((horario) => tarjeta(
    horario.dia + " · " + horario.hora, reservas[horario.id], "Cancelar turno",
    () => {
      const actuales = leerReservas();
      delete actuales[horario.id];
      guardarReservas(actuales);
      mostrar("reservas");
      porId("aviso").textContent = "Turno cancelado. El horario vuelve a estar libre.";
      porId("reservas").querySelector("h1").focus();
    }
  )));
  if (!guardadas.length) porId("guardadas").append(tarjeta("Aún no hay reservas", "Puedes elegir un turno en Horarios."));
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const nombre = porId("nombre").value.trim();
  const reservas = leerReservas();
  if (!nombre) {
    porId("error").textContent = "Escribe tu nombre y apellido.";
    porId("nombre").focus();
    return;
  }
  if (!seleccionado || reservas[seleccionado.id]) {
    porId("error").textContent = "Ese turno ya está ocupado. Elige otro en Horarios.";
    return;
  }
  reservas[seleccionado.id] = nombre;
  guardarReservas(reservas);
  const turnosLibres = horarios.length - Object.keys(reservas).length;
  console.log("Reserva confirmada", {
    turno: seleccionado.id,
    turnosLibres,
    hayDisponibilidad: turnosLibres > 0
  });
  confirmada = nombre + " · " + seleccionado.dia + " · " + seleccionado.hora;
  if (modoTemporal) confirmada += " · La reserva se conserva mientras esta pestaña esté abierta.";
  porId("aviso").textContent = "";
  location.hash = "confirmacion";
});

document.querySelectorAll("h1").forEach((titulo) => { titulo.tabIndex = -1; });
window.addEventListener("hashchange", () => {
  mostrar();
  document.querySelector(".view:not([hidden]) h1").focus();
});
window.addEventListener("storage", (evento) => {
  if (evento.key === clave && !modoTemporal) mostrar();
});
mostrar();