const mongoose = require('mongoose');
const dns = require("node:dns");

dns.setServers(['8.8.8.8', '8.8.4.4'])

const OPCIONES_CONEXION = {
  // Render puede tardar unos segundos en resolver el clúster de Atlas.
  serverSelectionTimeoutMS: 15000,
  maxPoolSize: 10,
  minPoolSize: 0,
  socketTimeoutMS: 45000
};

let cierreIntencional = false;

/**
 * Devuelve una descripción segura de la conexión (nunca incluye credenciales).
 */
function describirConexion() {
  const { host, name } = mongoose.connection;
  return `${host || 'host-desconocido'}/${name || 'base-desconocida'}`;
}

/**
 * Indica si la conexión con MongoDB está lista para usarse.
 */
function baseDeDatosConectada() {
  return mongoose.connection.readyState === 1;
}

async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI no está definido en las variables de entorno');
  }

  mongoose.set('strictQuery', true);
  cierreIntencional = false;

  await mongoose.connect(process.env.MONGO_URI, OPCIONES_CONEXION);
  console.log(`Conectado a la base de datos de MongoDB (${describirConexion()})`);

  mongoose.connection.on('error', (error) => {
    console.error('Error de conexión con MongoDB:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    if (!cierreIntencional) {
      console.warn('Conexión con MongoDB perdida. Mongoose intentará reconectarse.');
    }
  });

  return mongoose.connection;
}

async function disconnectDB() {
  cierreIntencional = true;
  await mongoose.disconnect();
}

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.describirConexion = describirConexion;
module.exports.baseDeDatosConectada = baseDeDatosConectada;
