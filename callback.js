import {clearCookie,createSessionToken,getRequestUrl,parseCookies,setCookie} from "../../../lib/http.js";
export default async function handler(req,res) {
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).send("Method not allowed");}
 const {APP_ORIGIN,DISCORD_CLIENT_ID,DISCORD_CLIENT_SECRET,DISCORD_REDIRECT_URI,SESSION_SECRET}=process.env;
 if(!APP_ORIGIN||!DISCORD_CLIENT_ID||!DISCORD_CLIENT_SECRET||!DISCORD_REDIRECT_URI||!SESSION_SECRET)return res.status(500).send("Discord OAuth is not fully configured.");
 const url=getRequestUrl(req),code=url.searchParams.get("code"),state=url.searchParams.get("state"),saved=parseCookies(req).rz0vn_oauth_state;
 clearCookie(res,"rz0vn_oauth_state");
 if(url.searchParams.get("error")||!code||!state||!saved||state!==saved)return res.redirect(302,new URL("/?vouchAuth=failed#vouches",APP_ORIGIN).toString());
 try {
  const tokenRes=await fetch("https://discord.com/api/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:DISCORD_CLIENT_ID,client_secret:DISCORD_CLIENT_SECRET,grant_type:"authorization_code",code,redirect_uri:DISCORD_REDIRECT_URI})});
  const token=await tokenRes.json(); if(!tokenRes.ok||!token.access_token)throw new Error("Discord token exchange failed");
  const userRes=await fetch("https://discord.com/api/users/@me",{headers:{Authorization:`Bearer ${token.access_token}`}});
  const discord=await userRes.json(); if(!userRes.ok||!discord.id||!discord.username)throw new Error("Discord identity lookup failed");
  const user={id:String(discord.id),username:String(discord.username).slice(0,80),globalName:String(discord.global_name||discord.username).slice(0,80),avatarUrl:discord.avatar?`https://cdn.discordapp.com/avatars/${discord.id}/${discord.avatar}.png?size=96`:`https://cdn.discordapp.com/embed/avatars/${Number(BigInt(discord.id)%6n)}.png`};
  setCookie(res,"rz0vn_session",createSessionToken(user),604800); return res.redirect(302,new URL("/#vouches",APP_ORIGIN).toString());
 } catch(error) { console.error("Discord OAuth callback failed:",error.message); return res.redirect(302,new URL("/?vouchAuth=failed#vouches",APP_ORIGIN).toString()); }
}
