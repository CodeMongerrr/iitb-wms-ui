export type Role = 'admin' | 'auditor' | 'technician'

export interface Me {
  id: number
  username: string
  role: Role
}

export interface Pallet {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string
  status: 'stored' | 'unloaded'
  loaded_at: string
  unloaded_at: string | null
  loaded_by: string | null
  unloaded_by: string | null
}

export interface Location {
  code: string
  kind: 'transfer' | 'storage'
  pallet: Pallet | null
}

export interface Counts {
  capacity: number
  occupied: number
  free: number
}

export interface Warehouse {
  columns: string[]
  rows: string[]
  locations: Location[]
  counts: Counts
}

export interface Operation {
  id: number
  kind: 'load' | 'unload'
  location: string
  pallet_number: string
  product_name: string
  user: string | null
  created_at: string
}

export interface Dashboard {
  counts: Counts
  history: { date: string; occupied: number; free: number }[]
  by_product: { product_name: string; pallets: number; quantity: number }[]
  recent_operations: Operation[]
  stored_pallets: Pallet[]
}

export interface Shuttle {
  identifier: string
  status: string
  battery_percent: number
  updated_at: string
}

export interface ManagedUser {
  id: number
  username: string
  role: Role
  is_active: boolean
  editable: boolean
  date_joined: string
  last_login: string | null
}
