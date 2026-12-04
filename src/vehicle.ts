const catalog = new Set(['2019 Toyota Corolla', '2022 Honda Civic', '2024 Ford Mustang Mach-E']);

export async function lookupVehicle(vehicle: string): Promise<boolean> {
  return catalog.has(vehicle);
}
