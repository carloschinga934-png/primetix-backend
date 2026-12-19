// middlewares/validateOrigin.js

export function validateOrigin(req, res, next) {

  const origin = req.headers.origin;
  const userAgent = req.headers['user-agent'];

  // 🔥 VALIDAR USER AGENT
  if (!userAgent) {
    return res.status(403).json({
      ok: false,
      message: 'User-Agent requerido'
    });
  }

  // 🔥 PERMITIR REQUESTS SIN ORIGIN
  // Electron, mobile apps, Postman, backend-to-backend, etc.
  if (!origin) {
    return next();
  }

  try {

    const hostname =
      new URL(origin).hostname;

    // 🔥 DOMINIOS PERMITIDOS
    const allowedDomains = [ 
      'sso.com.gt', 
      'asm.gt', 
      'localhost'
    ];

    const isAllowed =
      allowedDomains.some(domain =>
        hostname === domain ||
        hostname.endsWith(`.${domain}`)
      );

    if (!isAllowed) {

      return res.status(403).json({
        ok: false,
        message: 'Origin no permitido'
      });
    }

    next();

  } catch (error) {

    return res.status(403).json({
      ok: false,
      message: 'Origin inválido'
    });
  }
}

// export function validateOrigin(req, res, next) {

//   const origin = req.headers.origin;

//   // 🔥 PERMITIR REQUESTS SIN ORIGIN
//   if (!origin) {
//     return next();
//   }

//   try {

//     const hostname =
//       new URL(origin).hostname;

//     // 🔥 VALIDAR *.soyivm.com
//     const isAllowed =
//       hostname === 'soyivm.com' ||
//       hostname.endsWith('.soyivm.com');

//     if (!isAllowed) {

//       return res.status(403).json({
//         ok: false,
//         message: 'Origin no permitido'
//       });
//     }

//     next();

//   } catch (error) {

//     return res.status(403).json({
//       ok: false,
//       message: 'Origin inválido'
//     });
//   }
// }