import { Pokemon, PokemonResponse } from "@/pokemons";
import { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

// =============================================
// TIPOS
// =============================================

// Props define la forma de los parámetros que recibe la página
// params es Promise porque Next.js 16 las hizo asíncronas
// La ruta es /dashboard/pokemon/[id], por eso params tiene { id: string }
// Ejemplo: /dashboard/pokemon/25 → params → { id: "25" }
interface Props {
  params: Promise<{
    id: string;
  }>;
}

// =============================================
// GENERATE STATIC PARAMS (solo se ejecuta en build)
// =============================================

// Esta función solo se ejecuta DURANTE "npm run build"
// Le dice a Next.js: "estos son todos los IDs posibles, genéralos todos ahora"
//
// Sin esta función → la página es DINÁMICA (ƒ):
//   - En cada visita: ejecuta fetch, genera HTML, lo envía
//
// Con esta función → la página es ESTÁTICA (●):
//   - En build: ejecuta esto + fetch + genera HTML para cada ID
//   - En cada visita: SOLO SIRVE el HTML ya guardado, NO ejecuta nada
// =============================================
// GENERATE STATIC PARAMS (solo se ejecuta en build)
// =============================================

// Le dice a Next.js: "estos son todos los parámetros [id] posibles, pré-renderízalos todos en build"
// Sin ella → página DINÁMICA (ƒ): genera HTML en cada request
// Con ella → página ESTÁTICA (●): genera HTML una vez en build y revalida cada 3 meses
//
// FLUJO EN BUILD:
// 1. Se ejecuta esta función → devuelve [{ name: "bulbasaur" }, { name: "ivysaur" }, ...]
// 2. Next.js genera /dashboard/pokemon/bulbasaur, /dashboard/pokemon/ivysaur, etc.
// 3. Por cada uno, llama a generateMetadata() y a PokemonPage() con params = { name: "bulbasaur" }
// 4. El HTML resultante se guarda en disco y se sirve estáticamente
//
// NOTA: El ID ahora es el NOMBRE (string), no el número
// Antes usábamos el número (1-151), ahora usamos el nombre ("bulbasaur")
// Esto hace la URL más legible: /dashboard/pokemon/bulbasaur en vez de /dashboard/pokemon/1
export async function generateStaticParams() {
  // Petición a la PokeAPI para obtener los 151 pokémons de Kanto
  // fetch → Response (objeto con metadatos de la respuesta HTTP)
  // .then(res => res.json()) → lee el body y lo convierte a objeto JS
  // PokemonResponse es el tipo que define la estructura de la respuesta
  // data.results = [{ name: "bulbasaur", url: "https://..." }, ...]
  const data: PokemonResponse = await fetch(
    `https://pokeapi.co/api/v2/pokemon?limit=151`,
  ).then((res) => res.json());

  // Extrae SOLO el nombre de cada pokémon
  // Transformamos [{ name: "bulbasaur", url: "..." }, ...]
  // en        [{ name: "bulbasaur" }, { name: "ivysaur" }, ...]
  const static151Pokemon = data.results.map((pokemon) => ({
    name: pokemon.name,
  }));

  // Retorna los objetos que Next.js usará como params
  // Cada { name: "bulbasaur" } genera la ruta /dashboard/pokemon/bulbasaur
  // y luego PokemonPage recibe params = { name: "bulbasaur" }
  return static151Pokemon.map((name) => ({
    name: name,
  }));
}

// =============================================
// GENERATE METADATA (se ejecuta en build si es estático, o en cada visita si es dinámico)
// =============================================

// Esta función genera el <title> y <meta> de la página
// Se ejecuta ANTES que PokemonPage, en el mismo momento (build o request)
// Next.js la usa para el SEO: título de la pestaña, previsualización en redes, etc.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    // 1. params es una Promise → hay que esperarla con await
    //    await params → { id: "25" }
    //    Desestructuramos para obtener el id string
    const { id } = await params;

    // 2. Con el id "25" llamamos a getPokemon que pide a la PokeAPI
    //    getPokemon devuelve un objeto Pokemon con: id, name, sprites, types, etc.
    //    Desestructuramos renombrando id → pokemonId para no confundirlo
    //    con el id string del params. También obtenemos name
    //    Ejemplo: pokemonId = 25 (número), name = "pikachu"
    const { id: pokemonId, name } = await getPokemon(id);

    // 3. Retornamos el título y descripción para el <head> de la página
    //    El navegador mostrará: "#25 - pikachu" en la pestaña
    return {
      title: `#${pokemonId} - ${name}`,
      description: `Página del Pokémon ${name}`,
    };
  } catch {
    // Si getPokemon falla (ej: pokémon no existe), mostramos metadata genérica
    return {
      title: "Pokémon no encontrado",
      description: "No se pudo encontrar el Pokémon solicitado.",
    };
  }
}

// =============================================
// FUNCIÓN AUXILIAR: getPokemon
// =============================================

// Función que obtiene los datos de un pokémon desde la PokeAPI
// Recibe: id string (ej: "25")
// Devuelve: Promise<Pokemon> (objeto con todos los datos del pokémon)
// Tipado con la interfaz Pokemon definida en @/pokemons
const getPokemon = async (id: string): Promise<Pokemon> => {
  try {
    // Petición HTTP a la PokeAPI
    // Ejemplo: https://pokeapi.co/api/v2/pokemon/25
    // fetch devuelve un Response, no los datos todavía
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, {
      // cache: "force-cache" → guarda la respuesta en caché de Next.js
      // La primera vez pide a PokeAPI, las siguientes usa la caché
      next: {
        revalidate: 60 * 60 * 30 * 3, // Revalida cada 3 meses
      },
    });

    // Si la respuesta NO es OK (código 404, 500, etc.)
    // llamamos a notFound() que lanza un error especial
    // Next.js lo detecta y renderiza el not-found.tsx más cercano
    if (!res.ok) notFound();

    // res.json() lee el body de la respuesta y lo convierte a objeto JS
    // Esto SÍ ejecuta la petición real a PokeAPI
    const pokemon = await res.json();

    console.log("Se cargó:" + pokemon.name);
    return pokemon;
  } catch {
    // Si hay cualquier error (red, parseo, etc.), mostramos 404
    notFound();
  }
};

// =============================================
// PÁGINA PRINCIPAL: PokemonPage
// =============================================

// Esta es la página que se renderiza en /dashboard/pokemon/[id]
// Como tiene generateStaticParams, Next.js llama a esta función
// UNA VEZ POR CADA ID durante el build (151 veces para los 151 pokémons)
//
// FLUJO COMPLETO:
//
// 1. USUARIO VISITA /dashboard/pokemon/25
//    │
// 2. NEXT.JS BUSCA LA RUTA
//    │   /dashboard/pokemon/[id]/page.tsx
//    │   params = { id: "25" }
//    │
// 3. generateMetadata() ← opcional, para SEO
//    │   a. await params → { id: "25" }
//    │   b. await getPokemon("25") → fetch a PokeAPI
//    │   c. Retorna { title: "#25 - pikachu", ... }
//    │
// 4. PokemonPage() ← se ejecuta DESPUÉS de generateMetadata
//    │   a. await params → { id: "25" }
//    │   b. await getPokemon("25")
//    │      - Si ya está cacheado → usa caché (no fetch)
//    │      - Si no está cacheado → fetch real a PokeAPI
//    │   c. Renderiza el JSX con los datos del pokémon
//    │
// 5. SE ENVÍA EL HTML AL NAVEGADOR
//    │
// 6. EL NAVEGADOR PINTA EL HTML
//    │   No hay hidratación (Server Component, no tiene "use client")
export default async function PokemonPage({ params }: Props) {
  // 1. Obtener el id desde los parámetros de la URL
  //    params es Promise, hay que esperarla
  //    Ejemplo: { id: "25" }
  const { id } = await params;

  // 2. Obtener los datos del pokémon desde la PokeAPI
  //    getPokemon("25") → fetch → objeto Pokemon
  //    Si el pokémon no existe → notFound() → 404
  const pokemon = await getPokemon(id);

  // 3. Renderizar la UI con los datos del pokémon
  return (
    <div className="flex mt-5 flex-col items-center text-slate-800">
      <div className="relative flex flex-col items-center rounded-[20px] w-175 mx-auto bg-white bg-clip-border  shadow-lg  p-3">
        <div className="mt-2 mb-8 w-full">
          {/* Título: "#25 pikachu" */}
          <h1 className="px-2 text-xl font-bold text-slate-700 capitalize">
            #{pokemon.id} {pokemon.name}
          </h1>
          <div className="flex flex-col justify-center items-center mb-5">
            {/* Imagen principal: SVG dream-world de la PokeAPI */}
            {/* width=0 height=0 + style → el tamaño lo controla CSS */}
            <Image
              src={pokemon.sprites.other?.dream_world.front_default ?? ""}
              width={0}
              height={0}
              alt={`Imagen del pokemon ${pokemon.name}`}
              priority={false}
              style={{ width: "auto", height: "150px" }}
            />

            {/* Lista de movimientos del pokémon */}
            <div className="flex flex-wrap">
              {pokemon.moves.map((move) => (
                <p key={move.move.name} className="mr-2 capitalize">
                  {move.move.name}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Grid de 2 columnas con información adicional */}
        <div className="grid grid-cols-2 gap-4 px-2 w-full">

          {/* Tipos: "grass poison" */}
          <div className="flex flex-col items-start justify-center rounded-2xl bg-white bg-clip-border px-3 py-4  drop-shadow-lg ">
            <p className="text-sm text-gray-600">Types</p>
            <div className="text-base font-medium text-navy-700 flex">
              {pokemon.types.map((type) => (
                <p key={type.slot} className="mr-2 capitalize">
                  {type.type.name}
                </p>
              ))}
            </div>
          </div>

          {/* Peso */}
          <div className="flex flex-col items-start justify-center rounded-2xl bg-white bg-clip-border px-3 py-4  drop-shadow-lg ">
            <p className="text-sm text-gray-600">Peso</p>
            <span className="text-base font-medium text-navy-700 flex">
              {pokemon.weight}
            </span>
          </div>

          {/* Sprites normales: frente y espalda */}
          <div className="flex flex-col justify-center rounded-2xl bg-white bg-clip-border px-3 py-4  drop-shadow-lg">
            <p className="text-sm text-gray-600">Regular Sprites</p>
            <div className="flex justify-center">
              <Image
                src={pokemon.sprites.front_default}
                width={100}
                height={100}
                alt={`sprite ${pokemon.name}`}
              />

              <Image
                src={pokemon.sprites.back_default}
                width={100}
                height={100}
                alt={`sprite ${pokemon.name}`}
              />
            </div>
          </div>

          {/* Sprites shiny: frente y espalda (variante de color) */}
          <div className="flex flex-col justify-center rounded-2xl bg-white bg-clip-border px-3 py-4  drop-shadow-lg">
            <p className="text-sm text-gray-600">Shiny Sprites</p>
            <div className="flex justify-center">
              <Image
                src={pokemon.sprites.front_shiny}
                width={100}
                height={100}
                alt={`sprite ${pokemon.name}`}
              />

              <Image
                src={pokemon.sprites.back_shiny}
                width={100}
                height={100}
                alt={`sprite ${pokemon.name}`}
              />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
