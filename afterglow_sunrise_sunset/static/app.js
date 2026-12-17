const $ = id => document.getElementById(id);
const form = $("searchForm"), input = $("locationInput"), statusLine = $("status"), results = $("results");

function setStatus(message, error=false) { statusLine.textContent=message; statusLine.style.color=error?"#bd665e":""; }
function dateLabel(s) { return new Intl.DateTimeFormat(undefined,{weekday:"long",month:"long",day:"numeric"}).format(new Date(s+"T12:00:00")); }
function timeLabel(s) { return new Intl.DateTimeFormat(undefined,{hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s)); }
function nearest(times,target) { const t=new Date(target).getTime(); let best=0,d=Infinity; times.forEach((v,i)=>{let x=Math.abs(new Date(v).getTime()-t);if(x<d){d=x;best=i;}});return best; }
function avg(values,i,r=1) { let a=[];for(let n=Math.max(0,i-r);n<=Math.min(values.length-1,i+r);n++){let v=values[n];if(v!==null&&v!==undefined&&Number.isFinite(+v))a.push(+v);}return a.length?a.reduce((x,y)=>x+y,0)/a.length:null; }
function at(values,i) { let v=values?.[i];return v==null?null:+v; }
function pct(v) { return v==null?"N/A":Math.round(v)+"%"; }

function scoreSky(i,hourly,type) {
  const total=avg(hourly.cloud_cover,i), low=avg(hourly.cloud_cover_low,i), mid=avg(hourly.cloud_cover_mid,i);
  const high=avg(hourly.cloud_cover_high,i), rain=avg(hourly.precipitation_probability,i), visibility=avg(hourly.visibility,i);
  const code=at(hourly.weather_code,i);
  let score=48;
  if(mid!=null) score += mid>=15&&mid<=70?16:mid>85?-9:0;
  if(high!=null) score += high>=10&&high<=75?13:high>90?-7:0;
  if(low!=null) score -= low*.22;
  if(total!=null) score += total>=15&&total<=75?8:total>90?-18:0;
  if(rain!=null) score -= rain*.35;
  if(visibility!=null) score += visibility>=10000?8:visibility<3000?-14:visibility<6000?-6:0;
  if([45,48,61,63,65,80,81,82,95,96,99].includes(code)) score-=12;
  if(type==="sunrise"&&low!=null&&low>80) score-=5;
  score=Math.max(5,Math.min(95,Math.round(score)));
  const verdict=score>=75?"Promising conditions — worth setting an alarm.":score>=58?"Some potential — keep an eye on the changing sky.":score>=40?"Mixed conditions — colors may be limited.":"Low potential — clouds or weather may hide the colors.";
  return {score,verdict,total,midHigh:mid==null?high:high==null?mid:(mid+high)/2,rain,visibility};
}
function renderEvent(type,dt,d) {
  $(type+"Time").textContent=timeLabel(dt);$(type+"Sub").textContent="Local "+type+" time";
  $(type+"Score").textContent=d.score+"/100";$(type+"Meter").style.width=d.score+"%";$(type+"Verdict").textContent=d.verdict;
}
function renderReport(place,forecast) {
  const daily=forecast.daily,h=forecast.hourly,date=daily.time[0],sunrise=daily.sunrise[0],sunset=daily.sunset[0];
  const morning=scoreSky(nearest(h.time,sunrise),h,"sunrise"),evening=scoreSky(nearest(h.time,sunset),h,"sunset"),best=evening.score>=morning.score?evening:morning;
  $("placeName").textContent=place.name+(place.admin1?", "+place.admin1:"");
  $("placeMeta").textContent=(place.country||"")+" · "+(forecast.timezone||"Local time");
  $("todayLabel").textContent=dateLabel(date).toUpperCase();renderEvent("sunrise",sunrise,morning);renderEvent("sunset",sunset,evening);
  $("cloudValue").textContent=pct(best.total);$("cloudHint").textContent=best.total==null?"Not available":best.total<15?"Mostly clear":best.total<70?"Some cloud cover":"Very cloudy";
  $("highCloudValue").textContent=pct(best.midHigh);$("rainValue").textContent=pct(best.rain);
  $("visibilityValue").textContent=best.visibility==null?"N/A":(best.visibility/1000).toFixed(1)+" km";
  $("explanation").textContent="The estimate checks cloud layers around sunrise and sunset, rain probability, visibility, and weather conditions. Scattered mid- or high-level clouds can sometimes catch warm sunlight, while thick low clouds and rain can block the view. "+(evening.score>=morning.score?"Sunset currently has the higher estimated potential.":"Sunrise currently has the higher estimated potential.");
  results.classList.remove("hidden");
}
async function loadCoordinates(place) {
  setStatus("Reading the sky forecast…");
  const p=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,daily:"sunrise,sunset",hourly:"cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,visibility,weather_code",forecast_days:"1",timezone:"auto"});
  const res=await fetch("https://api.open-meteo.com/v1/forecast?"+p);if(!res.ok)throw Error("The weather service is unavailable right now.");
  const data=await res.json();if(!data.daily?.sunrise?.[0]||!data.daily?.sunset?.[0])throw Error("Sunrise/sunset data is unavailable for this location today.");
  renderReport({...place,timezone:data.timezone},data);setStatus("Forecast loaded. Conditions can change, so check again closer to the event.");
}
async function searchCity(name) {
  if(!name.trim())return;setStatus("Finding your location…");results.classList.add("hidden");
  try{const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(name)+"&count=1&language=en&format=json");if(!r.ok)throw Error("Could not search for that place.");
    const data=await r.json();if(!data.results?.length)throw Error("No matching city found. Try another spelling.");await loadCoordinates(data.results[0]);
  }catch(e){setStatus(e.message||"Something went wrong. Please try again.",true);}
}
form.addEventListener("submit",e=>{e.preventDefault();searchCity(input.value);});
$("locateButton").addEventListener("click",()=>{
  if(!navigator.geolocation)return setStatus("Location access is not supported by this browser.",true);
  setStatus("Requesting your location…");
  navigator.geolocation.getCurrentPosition(async pos=>{try{
    const {latitude,longitude}=pos.coords;const r=await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`);
    const d=await r.json(),place=d.results?.[0]||{name:"Your location",latitude,longitude};await loadCoordinates({...place,latitude,longitude});
  }catch(e){setStatus(e.message||"Could not load your local forecast.",true);}},()=>setStatus("Location permission was denied. Search for a city instead.",true),{enableHighAccuracy:false,timeout:10000});
});
