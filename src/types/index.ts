export interface ProductSpecs {
  [key: string]: string | number
}

export interface CardStyles {
  bgColor:      string
  textColor:    string
  accentColor:  string
  borderRadius: string
  shadow:       'none' | 'sm' | 'md' | 'lg' | 'xl'
  fontWeight:   'normal' | 'medium' | 'semibold' | 'bold'
}

export interface Product {
  id:          string
  title:       string
  description: string
  price:       number
  image:       string
  category:    string
  specs:       ProductSpecs
  styles:      CardStyles
  badge:       string | null
  inStock:     boolean
  featured:    boolean
  createdAt:   string
  updatedAt:   string
}

export interface CartItem {
  id:        string
  productId: string
  quantity:  number
  product:   Product
}

export interface SearchFilters {
  q?:         string
  category?:  string
  minPrice?:  string
  maxPrice?:  string
  sort?:      'relevance' | 'price_asc' | 'price_desc' | 'newest'
}

export interface AutocompleteResult {
  id:       string
  title:    string
  price:    number
  image:    string
  category: string
}

// Extend next-auth types
declare module 'next-auth' {
  interface User {
    role?:      string
    avatarUrl?: string | null
  }
  interface Session {
    user: {
      id:        string
      email:     string
      name:      string | null
      image:     string | null
      role:      string
      avatarUrl: string | null
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?:        string
    role?:      string
    avatarUrl?: string | null
  }
}
