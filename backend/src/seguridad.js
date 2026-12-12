// Middlewares de Express para proteger las rutas.
class Seguridad {
constructor(autenticacion) {
this.autenticacion = autenticacion;
}

// revisa que venga el token y deja el usuario en req.usuario
requiereLogin = (req, res, next) => {
const cabecera = req.headers.authorization || '';
const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
if (!token) return res.status(401).json({ error: 'Debe iniciar sesión' });
try {
req.usuario = this.autenticacion.verificarToken(token);
next();
} catch (e) {
return res.status(401).json({ error: 'La sesión expiró o no es válida' });
}

};

// solo deja pasar a los roles indicados
soloRol(...roles) {
return (req, res, next) => {
if (!roles.includes(req.usuario.rol)) {
return res.status(403).json({ error: 'No tiene permiso para esta acción' });
}

next();
};

}

}

module.exports = Seguridad;
