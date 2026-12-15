// public/js/app.js
// Referencias a los elementos del HTML
const formulario = document.querySelector("#form-producto");
const campoId = document.querySelector("#producto-id");
const estado = document.querySelector("#estado");
const sesion = document.querySelector("#sesion");
const formLogin = document.querySelector("#form-login");
const formRegistro = document.querySelector("#form-registro");
const bloqueRegistro = document.querySelector("#bloque-registro");
const btnCerrarSesion = document.querySelector("#btn-cerrar-sesion");
const seccionAdmin = document.querySelector("#seccion-admin");
const lista = document.querySelector("#lista-productos");

const API = "/api/productos";

// Parte 6: autenticación en el Front-end
async function iniciarSesion(correo, password) {
  const respuesta = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ correo, password }),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.mensaje);
  sessionStorage.setItem("token", datos.token);
  sessionStorage.setItem("usuario", JSON.stringify(datos.usuario));
  return datos.usuario;
}

async function registrarUsuario(nombre, correo, password) {
  const respuesta = await fetch("/api/auth/registro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre, correo, password }),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.mensaje);
  return datos;
}

function encabezadosAuth() {
  const token = sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function actualizarInterfaz() {
  const usuario = JSON.parse(sessionStorage.getItem("usuario") || "null");
  const esAdmin = usuario?.rol === "admin";
  seccionAdmin.hidden = !esAdmin;
  formLogin.hidden = Boolean(usuario);
  bloqueRegistro.hidden = Boolean(usuario);
  btnCerrarSesion.hidden = !usuario;
  sesion.textContent = usuario
    ? `Sesión: ${usuario.nombre} (${usuario.rol})`
    : "No ha iniciado sesión";
}

// Operaciones CRUD con JWT en escritura
async function listarProductos() {
  const respuesta = await fetch(API);
  if (!respuesta.ok) throw new Error("No se pudo cargar el catálogo");
  return respuesta.json();
}

async function guardarProducto(producto, id) {
  const respuesta = await fetch(id ? `${API}/${id}` : API, {
    method: id ? "PUT" : "POST",
    headers: {
      "Content-Type": "application/json",
      ...encabezadosAuth(),
    },
    body: JSON.stringify(producto),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error(datos.mensaje);
  return datos;
}

async function eliminarProducto(id) {
  const respuesta = await fetch(`${API}/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...encabezadosAuth(),
    },
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo eliminar");
  return datos;
}

async function pintarProductos() {
  try {
    const productos = await listarProductos();
    const usuario = JSON.parse(sessionStorage.getItem("usuario") || "null");
    const esAdmin = usuario?.rol === "admin";
    lista.replaceChildren();
    productos.forEach((p) => {
      const item = document.createElement("li");
      const texto = p.descripcion
        ? `${p.nombre} (${p.descripcion}) – $${p.precio}`
        : `${p.nombre} – $${p.precio}`;
      item.textContent = texto;
      if (esAdmin) {
        item.append(
          crearBoton("Editar", "editar", p.id),
          crearBoton("Eliminar", "eliminar", p.id),
        );
      }
      lista.append(item);
    });
  } catch (error) {
    estado.textContent = error.message;
  }
}

function crearBoton(texto, accion, id) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  return boton;
}

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const usuario = await iniciarSesion(
      formLogin.correo.value.trim(),
      formLogin.password.value,
    );
    estado.textContent = `Bienvenido, ${usuario.nombre}`;
    formLogin.reset();
    actualizarInterfaz();
    pintarProductos();
  } catch (error) {
    estado.textContent = error.message;
  }
});

formRegistro.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await registrarUsuario(
      formRegistro.nombre.value.trim(),
      formRegistro.correo.value.trim(),
      formRegistro.password.value,
    );
    estado.textContent = "Usuario registrado. Ahora puedes iniciar sesión.";
    formRegistro.reset();
    bloqueRegistro.open = false;
  } catch (error) {
    estado.textContent = error.message;
  }
});

btnCerrarSesion.addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("usuario");
  formulario.reset();
  campoId.value = "";
  estado.textContent = "Sesión cerrada";
  actualizarInterfaz();
  pintarProductos();
});

formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = campoId.value;
  const producto = {
    nombre: formulario.nombre.value.trim(),
    descripcion: formulario.descripcion.value.trim(),
    precio: Number(formulario.precio.value),
  };
  try {
    await guardarProducto(producto, id);
    estado.textContent = id ? "Actualizado" : "Creado";
    formulario.reset();
    campoId.value = "";
    pintarProductos();
  } catch (error) {
    estado.textContent = error.message;
  }
});

lista.addEventListener("click", async (e) => {
  const boton = e.target.closest("button[data-accion]");
  if (!boton) return;
  const id = boton.dataset.id;
  if (boton.dataset.accion === "eliminar") {
    if (!confirm("¿Eliminar este producto?")) return;
    try {
      await eliminarProducto(id);
      estado.textContent = "Eliminado";
      pintarProductos();
    } catch (error) {
      estado.textContent = error.message;
    }
  } else {
    try {
      const respuesta = await fetch(`${API}/${id}`);
      if (!respuesta.ok) throw new Error("No se pudo cargar el producto");
      const p = await respuesta.json();
      formulario.nombre.value = p.nombre;
      formulario.descripcion.value = p.descripcion ?? "";
      formulario.precio.value = p.precio;
      campoId.value = p.id;
      formulario.nombre.focus();
    } catch (error) {
      estado.textContent = error.message;
    }
  }
});

actualizarInterfaz();
pintarProductos();
