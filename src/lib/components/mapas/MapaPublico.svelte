<script lang="ts">
import { onMount } from 'svelte';
import * as env from '$app/env/public';
import type mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { LugarMapa } from '#lib/types/mapa.ts';
import type { LocalidadPublica } from '#lib/types/localidad.ts';
import { iconoCategoria } from './iconos';
let {lugares, localidades, localidadSeleccionada, vista3d=false, oscuro, zoomMaximo=12, pantallaCompleta=false, seleccionado, seleccionar}:{
    lugares:LugarMapa[];localidades:LocalidadPublica[];vista3d?:boolean;zoomMaximo?:number;
    oscuro?:boolean;pantallaCompleta?:boolean;seleccionado?:LugarMapa;seleccionar?:(grupo:LugarMapa[])=>void;localidadSeleccionada?:LocalidadPublica;
}=$props();
let contenedor:HTMLDivElement;
let mapa=$state<mapboxgl.Map|null>(null);
let fallo=$state('');
let listo=$state(false);
let encuadrado=false;
let libreria: typeof import('mapbox-gl').default;
let reducirMovimiento=$state(false);
onMount(()=>{
    const token=env.PUBLIC_MAPBOX_TOKEN;
    if(!token?.startsWith('pk.')) {fallo='El mapa no está configurado. Podés consultar los lugares en la lista.';return;}
    let activo=true;
    const preferencia=window.matchMedia('(prefers-reduced-motion: reduce)');
    const actualizar=()=>reducirMovimiento=preferencia.matches;
    actualizar();
    preferencia.addEventListener('change',actualizar);
    void import('mapbox-gl').then(({default:modulo})=>{
        if(!activo) return;
        libreria=modulo;
        const m=new libreria.Map({container:contenedor,accessToken:token,style:'mapbox://styles/mapbox/standard',center:[-54.17,-32.35],zoom:8,maxBounds:[[-55.7,-33.4],[-52.9,-31.4]],maxPitch:60});
        mapa=m;
        m.addControl(new libreria.NavigationControl(),pantallaCompleta?'top-left':'top-right');
        m.on('load',()=>{listo=true;fallo='';});
        m.on('error',()=>{fallo='No se pudo cargar una parte del mapa. Revisá la conexión; los lugares siguen disponibles en la lista.';});
    }).catch(()=>{if(activo) fallo='Tu navegador no pudo iniciar el mapa interactivo. Consultá los lugares en la lista.';});
    return ()=>{activo=false;preferencia.removeEventListener('change',actualizar);mapa?.remove();mapa=null;};
});
$effect(()=>{
    if(!mapa || !listo) return;
    mapa.easeTo({pitch:vista3d?60:0,bearing:vista3d?-20:0,duration:reducirMovimiento?0:500});
});
$effect(()=>{
    if(!mapa || !listo || oscuro===undefined) return;
    mapa.setConfigProperty('basemap','lightPreset',oscuro?'night':'day');
});
$effect(()=>{
    const m=mapa;
    if(!m || !listo) return;
    const grupos=new Map<string,LugarMapa[]>();
    for(const lugar of lugares) {
        const lat=Number(lugar.latitud),lon=Number(lugar.longitud);
        if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)continue;
        const clave=`${lon},${lat}`;
        grupos.set(clave,[...(grupos.get(clave)||[]),lugar]);
    }
    const marcadores:mapboxgl.Marker[]=[];
    const bounds=new libreria.LngLatBounds();
    for(const [clave,grupo] of grupos){
        const [lon,lat]=clave.split(',').map(Number);
        const contenido=document.createElement('div');
        for(const l of grupo){
            const a=document.createElement('a');a.href=`/lugares/${l.id}`;a.textContent=`${l.nombre} →`;a.style.cssText='display:block;color:#28654d;font-weight:600;padding:8px 0;';contenido.append(a);
            const p=document.createElement('p');p.textContent=`${l.categoria.nombre} · ${l.localidad}`;contenido.append(p);
        }
        const boton=document.createElement('button');boton.type='button';boton.textContent=grupo.length>1?String(grupo.length):'●';boton.setAttribute('aria-label',grupo.map(l=>l.nombre).join(', '));boton.style.cssText='background:#28654d;color:white;border:3px solid white;border-radius:50%;width:36px;height:36px;box-shadow:0 2px 8px #0005;cursor:pointer;';
        const tipo = grupo.find((lugar) => lugar.evento)?.categoria ?? grupo[0].categoria;
        const icono = iconoCategoria(tipo);
        if (icono) {
            boton.style.backgroundColor = icono.color;
            if (grupo.length === 1) {
                const imagen = document.createElement('img');
                imagen.decoding = 'async';
                imagen.fetchPriority = 'auto';
                imagen.src = icono.url;
                imagen.alt = '';
                imagen.style.cssText = 'width:20px;height:20px;margin:auto;';
                boton.replaceChildren(imagen);
            }
        }
        const marker=new libreria.Marker({element:boton}).setLngLat([lon,lat]);
        const alSeleccionar=seleccionar;
        if(alSeleccionar) boton.addEventListener('click',()=>alSeleccionar(grupo));
        else marker.setPopup(new libreria.Popup({offset:22}).setDOMContent(contenido));
        marker.addTo(m);
        marcadores.push(marker);bounds.extend([lon,lat]);
    }
    if(!bounds.isEmpty() && (!pantallaCompleta || !encuadrado)){
        m.fitBounds(bounds,{padding:pantallaCompleta?20:65,maxZoom:zoomMaximo,pitch:vista3d?60:0,bearing:vista3d?-20:0,duration:reducirMovimiento?0:500});
        encuadrado=true;
    }
    return ()=>marcadores.forEach(m=>m.remove());
});
$effect(()=>{
    if(!mapa || !listo || !seleccionado) return;
    const lat=Number(seleccionado.latitud), lon=Number(seleccionado.longitud);
    if(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat)<=90 && Math.abs(lon)<=180) {
        mapa.easeTo({center:[lon,lat],zoom:Math.max(mapa.getZoom(),13),pitch:vista3d?60:0,bearing:vista3d?-20:0,duration:reducirMovimiento?0:500});
    }
});
$effect(()=>{
    const m=mapa;
    const localidad=localidadSeleccionada;
    if(!m || !listo || !localidad) return;
    const lat=localidad.latitud, lon=localidad.longitud;
    if(lat===null || lon===null || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) return;
    const limites=localidad.limites;
    if(limites && limites.every(([lng,lat])=>Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lng)<=180 && Math.abs(lat)<=90)) {
        m.fitBounds(limites,{padding:60,maxZoom:13,pitch:vista3d?60:0,bearing:vista3d?-20:0,duration:reducirMovimiento?0:800});
    } else m.easeTo({center:[lon,lat],zoom:13,pitch:vista3d?60:0,bearing:vista3d?-20:0,duration:reducirMovimiento?0:800});
});
$effect(()=>{
    const m=mapa;
    if(!m || !listo) return;
    const marcadores:mapboxgl.Marker[]=[];
    for(const localidad of localidades) {
        const lat=localidad.latitud, lon=localidad.longitud;
        if(lat===null || lon===null || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) continue;
        const boton=document.createElement('button');
        boton.type='button';
        boton.setAttribute('aria-label','Explorar ' + localidad.nombre);
        boton.style.cssText='width:46px;height:46px;border:3px solid white;border-radius:50%;background:#b78936;color:white;box-shadow:0 3px 12px #0005;cursor:pointer;overflow:hidden;display:grid;place-items:center;font-size:24px;';
        if(localidad.icono) {
            const imagen=document.createElement('img');
            imagen.decoding='async';
            imagen.fetchPriority='auto';
            imagen.src=localidad.icono;
            imagen.alt='';
            imagen.style.cssText='width:100%;height:100%;object-fit:cover;';
            boton.append(imagen);
        } else boton.textContent='⌖';
        const enlace=document.createElement('a');
        enlace.href='/localidades/' + encodeURIComponent(localidad.slug);
        enlace.textContent='Explorar ' + localidad.nombre + ' →';
        enlace.style.cssText='color:#28654d;font-weight:600;';
        const contenido=document.createElement('div');
        contenido.append(enlace);
        if(localidad.descripcion) {
            const descripcion=document.createElement('p');
            descripcion.textContent=localidad.descripcion;
            contenido.append(descripcion);
        }
        marcadores.push(new libreria.Marker({element:boton})
            .setLngLat([lon,lat])
            .setPopup(new libreria.Popup({offset:25}).setDOMContent(contenido))
            .addTo(m));
    }
    return ()=>marcadores.forEach(marker=>marker.remove());
});</script>
<svelte:head><link rel="preconnect" href="https://api.mapbox.com" crossorigin="anonymous" /></svelte:head>
<div class="mapa" class:pantallaCompleta><div bind:this={contenedor} class="lienzo" aria-label="Mapa interactivo de lugares publicados" aria-busy={!listo && !fallo}></div>{#if !listo && !fallo}<p class="cargando" role="status">Cargando mapa…</p>{/if}{#if fallo}<p class="fallo" role="status">{fallo}</p>{/if}</div>
<style>.cargando{position:absolute;inset:50% 16px auto;margin:0;text-align:center;color:var(--color-muted);font-size:14px;pointer-events:none}.mapa{position:relative;min-height:500px;height:65vh;border-radius:16px;overflow:hidden;background:#e6ede5}.lienzo{width:100%;height:100%}.fallo{position:absolute;bottom:16px;left:16px;right:16px;padding:14px;border-radius:8px;background:white;color:#8a4120;box-shadow:0 2px 10px #0002;font-size:13px}@media(max-width:600px){.mapa{min-height:380px;height:55vh}}.mapa.pantallaCompleta{height:100%;min-height:0;border-radius:0}.pantallaCompleta :global(.mapboxgl-ctrl-top-left){top:64px}</style>
