import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiFetch, clearApiCache } from '../services/api'
import {
  CAR_CITIES,
  CONTACT,
  EXPERIENCES,
  HERO_SLIDES,
  OTHER_LOCATIONS,
  PACKAGES,
  RATINGS,
  REGIONS,
  REVIEWS,
  STOP_INFO,
  VEHICLES,
} from '../data'

const INITIAL_STATE = {
  contact: CONTACT,
  ratings: RATINGS,
  heroSlides: HERO_SLIDES,
  otherLocations: OTHER_LOCATIONS,
  stopInfo: STOP_INFO,
  regions: REGIONS,
  packages: PACKAGES,
  vehicles: VEHICLES,
  carCities: CAR_CITIES,
  experiences: EXPERIENCES,
  reviews: REVIEWS,
  loaded: false,
}

const CatalogContext = createContext(INITIAL_STATE)

export function CatalogProvider({ children }) {
  const [state, setState] = useState(INITIAL_STATE)

  const refresh = useCallback(() => {
    clearApiCache()
    return Promise.allSettled([
      apiFetch('/site-config'),
      apiFetch('/destinations'),
      apiFetch('/packages'),
      apiFetch('/cars/overview'),
      apiFetch('/experiences'),
      apiFetch('/reviews'),
    ]).then(([cfg, dest, pkgs, cars, exps, revs]) => {
      setState((prev) => ({
        ...prev,
        ...(cfg.status === 'fulfilled' && cfg.value?.data
          ? {
              contact: cfg.value.data.contact || prev.contact,
              ratings: cfg.value.data.ratings || prev.ratings,
              heroSlides: cfg.value.data.heroSlides || prev.heroSlides,
              otherLocations: cfg.value.data.otherLocations || prev.otherLocations,
              stopInfo: cfg.value.data.stopInfo || prev.stopInfo,
            }
          : {}),
        ...(dest.status === 'fulfilled' && dest.value?.data
          ? {
              regions: dest.value.data.regions || prev.regions,
              otherLocations: dest.value.data.otherLocations || prev.otherLocations,
            }
          : {}),
        ...(pkgs.status === 'fulfilled' && pkgs.value?.data ? { packages: pkgs.value.data || prev.packages } : {}),
        ...(cars.status === 'fulfilled' && cars.value?.data
          ? {
              vehicles: cars.value.data.vehicles || prev.vehicles,
              carCities: cars.value.data.cities || prev.carCities,
            }
          : {}),
        ...(exps.status === 'fulfilled' && exps.value?.data ? { experiences: exps.value.data || prev.experiences } : {}),
        ...(revs.status === 'fulfilled' && revs.value?.data
          ? {
              reviews: revs.value.data.reviews || prev.reviews,
              ratings: revs.value.data.ratings || prev.ratings,
            }
          : {}),
        loaded: true,
      }))
    })
  }, [])

  useEffect(() => {
    let alive = true
    if (alive) refresh()
    return () => {
      alive = false
    }
  }, [refresh])

  return <CatalogContext.Provider value={{ ...state, refresh }}>{children}</CatalogContext.Provider>
}

export const useCatalog = () => useContext(CatalogContext)
