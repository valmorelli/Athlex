const especialidades = [
  "Vallas", "Velocidad", "Fondo", "Medio fondo", "Obstáculos", "Saltos",
  "Lanzamientos", "Heptatlón / Decatlón", "Marcha atlética",
];

export function Especialidad({ inicial = "" }: { inicial?: string }) {
  return <select name="especialidadPrincipal" defaultValue={inicial}>
    <option value="">Sin definir</option>
    {inicial && !especialidades.includes(inicial) && <option>{inicial}</option>}
    {especialidades.map(nombre => <option key={nombre}>{nombre}</option>)}
  </select>;
}
