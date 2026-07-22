"use client"

import { useState, useEffect } from "react"
import { formatCurrency as baseFormatCurrency } from "@/lib/utils"

export function useCurrency(): (amount: number) => string {
  const [currency, setCurrency] = useState("USD")

  useEffect(() => {
    const stored = sessionStorage.getItem("kswms_business_currency")
    if (stored && stored !== "USD") {
      setCurrency(stored)
    }
  }, [])

  return (amount: number) => baseFormatCurrency(amount, currency)
}
