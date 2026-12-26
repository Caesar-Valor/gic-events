# Poner la página y el panel en línea

Los pasos van en orden. Los comandos son para PowerShell, desde `C:\dev\gic-events`. Al final de cada paso dice qué debes ver; si ves otra cosa, detente ahí.

Este repositorio es público: los correos y las claves se escriben solo en los comandos y en las pantallas de Cloudflare y Resend, nunca en un archivo que se suba.

## 0. Preparar la ventana

```powershell
cd C:\dev\gic-events
npx wrangler login
npx wrangler whoami
```

Si dice que ya entraste con un API Token, quítalo solo de esta ventana con `Remove-Item Env:CLOUDFLARE_API_TOKEN` y repite.

Tu subdominio `workers.dev` es el mismo del panel de Fecafe (`https://panel.TU-SUBDOMINIO.workers.dev`). Pon el tuyo:

```powershell
$sub = "TU-SUBDOMINIO"
$web = "https://gic-web.$sub.workers.dev"
$panel = "https://gic-panel.$sub.workers.dev"
```

Si cierras la ventana, vuelve a correr el `cd` y estas tres líneas.

**Debes ver:** en `whoami`, la misma cuenta donde está el panel de Fecafe.

## 1. La base de datos y los archivos

```powershell
npx wrangler d1 create gic-events --location enam --update-config=false
npx wrangler r2 bucket create gic-media --location enam --update-config=false
```

Si el segundo dice que R2 no está activado, actívalo en https://dash.cloudflare.com > **R2** y repítelo. Puede pedir un método de pago; los primeros 10 GB no se cobran.

Edita **los dos** archivos, `backend\site\wrangler.jsonc` y `backend\panel\wrangler.jsonc`:

- `database_id`: el que mostró el primer comando, en lugar de `PENDIENTE`.
- `URL_PANEL`: la dirección de `$panel`, sin barra al final.

Ninguno de los dos es secreto: pueden ir en el commit.

**Debes ver:** un `database_id` con forma `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`, y `Created bucket 'gic-media'`.

## 2. Las tablas, las fotos y los videos

```powershell
npm run migrar -- --remoto
npm run media:inicial -- --remoto
```

El segundo sube unos 42 MB: puede tardar varios minutos. Si se corta, repítelo; no duplica nada.

**Debes ver:** `✓ Base al día (Cloudflare)`, `✓ 8 fotos en la galería`, `✓ 2 videos subidos (Cloudflare)` y dos líneas que empiezan con `PUBLIC_`. Guárdalas para el paso 3.

## 3. Turnstile, Resend y los secretos

**Turnstile.** En https://dash.cloudflare.com > **Turnstile** > **Add widget**:

- Nombre: `GIC solicitudes`.
- Hostname: `gic-web.TU-SUBDOMINIO.workers.dev`, sin `https://`.
- Modo: **Managed**. Pre-clearance: **No**.

Te da una **Site Key** (pública) y una **Secret Key**.

**Resend.** En https://resend.com > **API Keys** > **Create API Key**, con permiso **Sending access**. La clave se muestra una sola vez.

**Variables de la página.** Abre el archivo con `notepad .env.production` (git lo ignora) y pega, con tus valores:

```
SITE_URL=https://gic-web.TU-SUBDOMINIO.workers.dev
PUBLIC_NOINDEX=true
PUBLIC_TURNSTILE_SITEKEY=LA-SITE-KEY
PUBLIC_HERO_VIDEO_URL=LA-LINEA-DEL-PASO-2
PUBLIC_VIDEO_URL=LA-LINEA-DEL-PASO-2
```

`PUBLIC_NOINDEX=true` pide a Google que no muestre esta dirección de prueba.

**Secretos.** Cada comando pide el valor: pégalo y pulsa Enter (no se ve mientras lo pegas). La primera vez pregunta si quieres crear el Worker: responde `y`.

```powershell
npx wrangler secret put TURNSTILE_SECRET -c backend/site/wrangler.jsonc
npx wrangler secret put RESEND_API_KEY -c backend/site/wrangler.jsonc
npx wrangler secret put RESEND_API_KEY -c backend/panel/wrangler.jsonc
```

`CLAVE_HUELLA` la inventa tu PC y queda copiada, lista para pegar:

```powershell
([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')) | Set-Clipboard
npx wrangler secret put CLAVE_HUELLA -c backend/site/wrangler.jsonc
```

Comprueba:

```powershell
npx wrangler secret list -c backend/site/wrangler.jsonc
npx wrangler secret list -c backend/panel/wrangler.jsonc
```

**Debes ver:** tres nombres en el primero (`TURNSTILE_SECRET`, `RESEND_API_KEY`, `CLAVE_HUELLA`) y uno en el segundo (`RESEND_API_KEY`).

## 4. Desplegar

```powershell
npm run desplegar -- web
npm run desplegar -- panel
```

Si falta algo de los pasos anteriores, el comando lo dice y no publica nada. Comprueba:

```powershell
$video = ((Get-Content .env.production) -match '^PUBLIC_VIDEO_URL=') -replace '^PUBLIC_VIDEO_URL=',''
curl.exe -s -o NUL -w "%{http_code}`n" "$web/"
curl.exe -s -o NUL -w "%{http_code}`n" "$web/api/galeria"
curl.exe -s -o NUL -w "%{http_code}`n" -r 0-1 "$web$video"
curl.exe -s -o NUL -w "%{http_code}`n" "$web/api/solicitudes"
curl.exe -s -o NUL -w "%{http_code}`n" "$panel/"
curl.exe -s -o NUL -w "%{http_code}`n" "$panel/api/yo"
curl.exe -s -o NUL -w "%{http_code}`n" "$panel/api/solicitudes"
```

**Debes ver:** `200`, `200`, `206`, `404`, `403`, `403`, `403`. La dirección nueva puede tardar un minuto en responder. Si el panel contesta otra cosa que 403, no sigas.

No envíes todavía una solicitud: falta decir a qué correo llega el aviso (paso 6).

## 5. Proteger el panel con Access

El equipo de Zero Trust y la entrada con código por correo (One-time PIN) ya existen: son los de Fecafe. Lo que se crea aquí es aparte y no la toca.

1. En **Zero Trust > Access controls > Policies**, crea la política **Equipo GIC**: acción **Allow**, **Include > Emails**, con los correos uno por uno. Empieza solo con el tuyo. Nunca «Emails ending in» con `gmail.com`: dejaría pasar a cualquiera con Gmail.
2. Busca los tres identificadores:

```powershell
npx cf auth login
npx cf workers list
npx cf zero-trust access policies list
npx cf zero-trust identity-providers list
```

3. Pon los `id` de `gic-panel`, de **Equipo GIC** (no el de «Correos Autorizados») y de One-time PIN:

```powershell
$worker = "ID-DE-GIC-PANEL"
$politica = "ID-DE-EQUIPO-GIC"
$pin = "ID-DE-ONE-TIME-PIN"
```

4. Prepara la aplicación y revísala. `--dry-run` no crea nada:

```powershell
$app = @{ type='self_hosted'; name='Panel-GIC'; session_duration='24h'; destinations=@(@{type='worker'; worker_id=$worker}); policies=@(@{id=$politica; precedence=1}); allowed_idps=@($pin); auto_redirect_to_identity=$true } | ConvertTo-Json -Depth 5 -Compress
npx cf zero-trust access applications create --dry-run --body ($app -replace '"','\"')
```

El nombre va sin espacios a propósito: con espacios, PowerShell parte el texto y el comando falla.

5. Si los tres identificadores salen bien, créala y cierra la sesión:

```powershell
npx cf zero-trust access applications create --body ($app -replace '"','\"')
npx cf auth logout
```

Copia el `aud` de la respuesta.

6. En `backend\panel\wrangler.jsonc` pon:
   - `TEAM_DOMAIN`: `https://NOMBRE-DEL-EQUIPO.cloudflareaccess.com`, el mismo de Fecafe.
   - `POLICY_AUD`: el `aud` que copiaste. **No** el de Fecafe: cada aplicación tiene el suyo.

```powershell
npm run desplegar -- panel
```

No actives **Protect all Workers**: cerraría también la página.

**Debes ver:** al abrir `$panel` en una ventana privada, la página de Cloudflare que pide el correo. Después del código, el panel dice que tu correo no está dado de alta. Eso confirma que Access funciona.

## 6. Darte de alta y poner el correo de los avisos

```powershell
npm run usuario -- --correo TU-CORREO --rol admin --remoto
```

Tiene que ser el mismo correo de la política. Recarga el panel, entra a **Ajustes**, escribe el correo que recibe los avisos, guarda y toca **Enviar correo de prueba**.

Sin un dominio verificado, Resend solo entrega al correo de tu cuenta de Resend: usa ese por ahora.

**Debes ver:** las tres secciones del panel, y el correo de prueba en tu bandeja. Si no llega, mira en «No deseados».

## 7. Prueba final, con el teléfono y datos móviles

Sin wifi. Si hay un iPhone a mano, repítela ahí.

1. Abre la página y envía una solicitud. **Debes ver:** «¡Gracias! Recibimos tu solicitud.»
2. Espera el correo. **Debes ver:** el asunto «Nueva solicitud: …», y que «Responder» va al correo que escribiste en el formulario.
3. Toca «Abrir en el panel». **Debes ver:** esa misma solicitud, después de entrar con el código.
4. Cambia el estado y agrega una nota.
5. En **Galería**, sube una foto tomada con el teléfono. Al minuto, recarga la página: **debes ver** la foto al final de la galería.
6. Reproduce «Nuestro trabajo en video» y adelántalo.
7. Borra la foto de prueba y, en la solicitud, usa «Borrar datos de la persona».

Luego, en https://dash.cloudflare.com > **Workers & Pages > gic-panel > Metrics**, mira **CPU time**. **Debe estar** por debajo de 10 ms. Si lo pasa, dímelo antes de darle el panel al cliente.

---

## Dar o quitar acceso a alguien

```powershell
npm run usuario -- --correo CORREO --rol contenido --remoto
npm run usuario -- --correo CORREO --baja --remoto
```

`admin` ve todo; `contenido`, solo la galería. Agrégalo o quítalo también en la política **Equipo GIC**. La baja surte efecto de inmediato.

## Volver a la versión anterior

```powershell
npx wrangler rollback -c backend/site/wrangler.jsonc
npx wrangler rollback -c backend/panel/wrangler.jsonc
```

Vuelve el código y la página. No cambia la base, los archivos ni los secretos.

## Recuperar la base

Cloudflare guarda los últimos 7 días. Antes de un cambio delicado, anota el punto de regreso:

```powershell
npx wrangler d1 time-travel info gic-events -c backend/panel/wrangler.jsonc
```

Para volver, con ese `bookmark` o con una hora (la de Santo Domingo termina en `-04:00`):

```powershell
npx wrangler d1 time-travel restore gic-events -c backend/panel/wrangler.jsonc --bookmark EL-BOOKMARK
npx wrangler d1 time-travel restore gic-events -c backend/panel/wrangler.jsonc --timestamp "2027-01-15T09:00:00-04:00"
```

**Ojo:** se pierde todo lo que llegó después de ese momento, y vuelven los datos de personas que se hayan borrado desde entonces: hay que borrarlos otra vez. Las fotos borradas de R2 no se recuperan.

## Cuando el cliente ya use el enlace nuevo

- Pon este repositorio en privado: GitHub > **Settings > General > Danger Zone > Change visibility**. En el plan gratis de GitHub, eso apaga la vista previa de GitHub Pages.
- Verifica un dominio en Resend y cambia `CORREO_REMITENTE` en los dos `wrangler.jsonc`. Hasta entonces los avisos solo llegan al correo de tu cuenta.
- Con el dominio definitivo: agrégalo en Turnstile, cambia `SITE_URL`, quita `PUBLIC_NOINDEX` y despliega la página otra vez.
