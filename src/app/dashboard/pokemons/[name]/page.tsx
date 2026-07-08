import { Pokemon, PokemonResponse } from "@/pokemons";
import { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

// =============================================
// TIPOS
// =============================================

// Props define la forma de los parámetros que recibe la página
// params es Promise porque Next.js 16 las hizo asíncronas
// El nombre de la clave (name) debe coincidir con el segmento dinámico
// Como la carpeta se llama [name], params tiene { name: string }
// Ejemplo: /dashboard/pokemons/pikachu → params → { name: "pikachu" }
interface Props {
  params: Promise<{
    name: string;
  }>;
}

// =============================================
// GENERATE STATIC PARAMS (solo se ejecuta en build)
// =============================================

// Le dice a Next.js: "estos son todos los parámetros [name] posibles,
// pré-renderízalos todos en build"
//
// Sin esta función → página DINÁMICA (ƒ): genera HTML en cada request
// Con esta función → página ESTÁTICA (●): genera HTML en build y revalida
//
// FLUJO EN BUILD:
// 1. Esta función devuelve [{ name: "bulbasaur" }, { name: "ivysaur" }, ...]
// 2. Next.js genera /dashboard/pokemons/bulbasaur, /dashboard/pokemons/ivysaur...
// 3. Por cada uno, llama a generateMetadata() y a PokemonPage()
//    con params = { name: "bulbasaur" }
// 4. El HTML generado se guarda en disco y se sirve estáticamente
export async function generateStaticParams() {
  // ============================================
  // PASO 1: OBTENER LA LISTA DE 151 POKÉMONS
  // ============================================

  // Petición a la PokeAPI
  // fetch devuelve un objeto Response (contiene metadatos HTTP: status, headers, etc.)
  // .then(res => res.json()) → lee el body de la respuesta y lo convierte a objeto JS
  // PokemonResponse es el tipo que define la estructura de la respuesta:
  //   { count: 151, next: null, previous: null,
  //     results: [{ name: "bulbasaur", url: "..." }, ...] }
  const data: PokemonResponse = await fetch(
    `https://pokeapi.co/api/v2/pokemon?limit=151`,
  ).then((res) => res.json());

  // ============================================
  // PASO 2: EXTRAER SOLO LOS NOMBRES
  // ============================================

  // Transformamos [{ name: "bulbasaur", url: "..." }, ...]
  // en        [{ name: "bulbasaur" }, { name: "ivysaur" }, ...]
  // Solo nos interesa el name, la url no la necesitamos
  const static151Pokemon = data.results.map((pokemon) => ({
    name: pokemon.name,
  }));

  // ============================================
  // PASO 3: DEVOLVER LOS PARÁMETROS A NEXT.JS
  // ============================================

  // Cada objeto { name: "bulbasaur" } genera la ruta /dashboard/pokemons/bulbasaur
  // PokemonPage recibirá params = { name: "bulbasaur" }
  return static151Pokemon;
}

// =============================================
// GENERATE METADATA
// =============================================

// Se ejecuta ANTES que PokemonPage, en el mismo momento (build o request)
// Genera el <title> y <meta> de la página para el SEO
// El navegador muestra estos valores en la pestaña y en previsualizaciones
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    // PASO 1: OBTENER EL NOMBRE DESDE LA URL
    // La URL es /dashboard/pokemons/bulbasaur
    // params → Promise { name: "bulbasaur" }
    // await params → { name: "bulbasaur" }
    // Desestructuramos para obtener name
    const { name } = await params;

    // PASO 2: OBTENER DATOS DEL POKÉMON
    // Llamamos a getPokemon con el nombre (e.g. "bulbasaur")
    // La PokeAPI acepta tanto números como nombres en la URL
    // getPokemon devuelve un objeto Pokemon con todos los datos
    // Desestructuramos:
    //   - id → pokemonId (número, ej: 1) para el título "#1"
    //   - name → nombre del pokémon (string, ej: "bulbasaur")
    const { id: pokemonId, name: pokemonName } = await getPokemon(name);

    // PASO 3: RETORNAR METADATA
    // El navegador mostrará en la pestaña: "#1 - bulbasaur"
    return {
      title: `#${pokemonId} - ${pokemonName}`,
      description: `Página del Pokémon ${pokemonName}`,
    };
  } catch {
    // Si getPokemon falla (pokémon no existe, error de red, etc.)
    // mostramos metadata genérica de "no encontrado"
    return {
      title: "Pokémon no encontrado",
      description: "No se pudo encontrar el Pokémon solicitado.",
    };
  }
}

// =============================================
// FUNCIÓN AUXILIAR: getPokemon
// =============================================

// Obtiene los datos de un pokémon desde la PokeAPI
// Recibe: name string (ej: "bulbasaur")
// Devuelve: Promise<Pokemon> (objeto tipado con todos los datos)
//
// Tipos de caché disponibles en Next.js:
// - cache: "force-cache" → guarda en caché permanentemente (nunca revalida)
// - cache: "no-store" → nunca guarda en caché (siempre fetch)
// - next: { revalidate: N } → guarda en caché por N segundos
//
// En nuestro caso usamos revalidate: 60 * 60 * 30 * 3 = 324000 segundos = ~3 meses
// Significa: la primera vez pide a PokeAPI, las siguientes 3 meses usa la caché,
// después de 3 meses vuelve a pedir a PokeAPI
const getPokemon = async (name: string): Promise<Pokemon> => {
  try {
    // Petición HTTP a la PokeAPI
    // Ejemplo: https://pokeapi.co/api/v2/pokemon/bulbasaur
    // fetch → objeto Response (aún no tenemos los datos)
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`, {
      next: {
        revalidate: 60 * 60 * 30 * 3, // 3 meses en segundos
      },
    });

    // Si la respuesta NO es OK (código 404, 500, etc.)
    // notFound() lanza un error especial que Next.js captura
    // y renderiza el not-found.tsx más cercano en el árbol de rutas
    // En este caso, buscaría: /dashboard/pokemons/[name]/not-found.tsx
    //   → /dashboard/pokemons/not-found.tsx
    //   → /dashboard/not-found.tsx
    //   → /not-found.tsx
    if (!res.ok) notFound();

    // res.json() lee el body de la respuesta y lo convierte a objeto JS
    // Esto SÍ ejecuta la conexión real a PokeAPI y descarga los datos
    // El resultado coincide con la interfaz Pokemon
    const pokemon = await res.json();

    console.log("Se cargó:" + pokemon.name);
    return pokemon;
  } catch {
    // Captura cualquier error: red caída, timeout, JSON inválido, etc.
    // Todos llevan al 404
    notFound();
  }
};

// =============================================
// PÁGINA PRINCIPAL: PokemonPage
// =============================================

// Ruta: /dashboard/pokemons/[name]
// Renderiza la página de detalle de un pokémon individual
//
// FLUJO COMPLETO DESDE QUE EL USUARIO HACE CLICK:
//
// 1. USUARIO HACE CLICK EN "bulbasaur" EN EL GRID
//    |
// 2. Navega a /dashboard/pokemons/bulbasaur
//    |
// 3. NEXT.JS VERIFICA LA CACHÉ
//    |   - Si el HTML estático existe en .next → lo sirve directamente (no ejecuta nada)
//    |   - Si pasaron 3 meses → revalida: ejecuta generateMetadata + PokemonPage
//    |   - Si el pokémon no está en generateStaticParams → trata como dinámico
//    |
// 4. generateMetadata() — opcional, solo para SEO
//    |   a. await params → { name: "bulbasaur" }
//    |   b. getPokemon("bulbasaur") → fetch a PokeAPI (o caché)
//    |   c. Retorna { title: "#1 - bulbasaur", ... }
//    |
// 5. PokemonPage() — renderiza el HTML
//    |   a. await params → { name: "bulbasaur" }
//    |   b. getPokemon("bulbasaur") → datos del pokémon
//    |   c. Genera JSX con nombre, imagen, tipos, movimientos, sprites
//    |
// 6. SE ENVÍA EL HTML AL NAVEGADOR
//    |
// 7. EL NAVEGADOR PINTA EL HTML
//    |   No hay hidratación porque es Server Component (no tiene "use client")
export default async function PokemonPage({ params }: Props) {
  // PASO 1: OBTENER EL NOMBRE DESDE LA URL
  // await params → { name: "bulbasaur" }
  // Desestructuramos name = "bulbasaur"
  const { name } = await params;

  // PASO 2: OBTENER DATOS DEL POKÉMON
  // getPokemon("bulbasaur") → fetch → objeto Pokemon
  // Si no existe → notFound() → 404
  const pokemon = await getPokemon(name);

  // PASO 3: RENDERIZAR LA UI
  return (
    <div className="flex mt-5 flex-col items-center text-slate-800">
      {/* Tarjeta principal con sombra y bordes redondeados */}
      <div className="relative flex flex-col items-center rounded-[20px] w-175 mx-auto bg-white bg-clip-border  shadow-lg  p-3">
        <div className="mt-2 mb-8 w-full">
          {/* Título: "#1 bulbasaur" */}
          <h1 className="px-2 text-xl font-bold text-slate-700 capitalize">
            #{pokemon.id} {pokemon.name}
          </h1>
          <div className="flex flex-col justify-center items-center mb-5">
            {/* Imagen SVG desde la PokeAPI (dream_world) */}
            {/* width=0 height=0 + style → el tamaño lo define CSS */}
            <Image
              src={pokemon.sprites.other?.dream_world.front_default ?? ""}
              width={0}
              height={0}
              alt={`Imagen del pokemon ${pokemon.name}`}
              priority={false}
              style={{ width: "auto", height: "150px" }}
            />

            {/* Lista de movimientos: el pokémon puede aprender varios */}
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

          {/* TIPOS: ej: "grass poison" */}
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

          {/* PESO: valor numérico */}
          <div className="flex flex-col items-start justify-center rounded-2xl bg-white bg-clip-border px-3 py-4  drop-shadow-lg ">
            <p className="text-sm text-gray-600">Peso</p>
            <span className="text-base font-medium text-navy-700 flex">
              {pokemon.weight}
            </span>
          </div>

          {/* SPRITES NORMALES: frente y espalda */}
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

          {/* SPRITES SHINY: variante de color, frente y espalda */}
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
