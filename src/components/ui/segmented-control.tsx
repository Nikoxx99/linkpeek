"use client"

import * as React from "react"
import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { cn } from "cn"

type SegmentedOption = {
  value: string
  label: React.ReactNode
  icon?: React.ReactNode
  disabled?: boolean
}

// Selección exclusiva entre pocas opciones de igual peso. Semántica de radio:
// flechas para moverse, una sola parada de tabulación. Los segmentos comparten
// ancho, así que el indicador solo se traslada.
function SegmentedControl({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  size = "default",
  className,
  ...props
}: Omit<RadioGroupPrimitive.Props, "value" | "defaultValue" | "onValueChange"> & {
  options: SegmentedOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: "sm" | "default"
}) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const index = options.findIndex((option) => option.value === value)

  return (
    <RadioGroupPrimitive
      data-slot="segmented-control"
      data-size={size}
      value={value}
      onValueChange={(next) => {
        setUncontrolled(next as string)
        onValueChange?.(next as string)
      }}
      style={{ "--segment-count": options.length, "--segment-index": Math.max(index, 0) } as React.CSSProperties}
      className={cn(
        "relative isolate inline-grid w-fit auto-cols-fr grid-flow-col rounded-lg bg-muted p-[3px] text-sm data-[size=default]:h-10 data-[size=sm]:h-8 data-[size=sm]:text-[0.8125rem] pointer-coarse:data-[size=default]:h-11",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="segmented-control-indicator"
        data-hidden={index < 0 || undefined}
        className="pointer-events-none absolute inset-y-[3px] left-[3px] -z-1 w-[calc((100%-6px)/var(--segment-count))] translate-x-[calc(var(--segment-index)*100%)] rounded-md bg-background shadow-[0_1px_2px_rgb(17_17_17/0.06),0_2px_8px_-2px_rgb(17_17_17/0.10)] transition-[translate,opacity] duration-(--duration-spring) ease-(--ease-spring) data-hidden:opacity-0 dark:bg-input/40 dark:shadow-none"
      />
      {options.map((option) => (
        <RadioPrimitive.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          nativeButton
          render={<button type="button" />}
          data-slot="segmented-control-item"
          className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap text-muted-foreground outline-none transition-[color,scale] duration-(--duration-normal) ease-(--ease-spring) select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96] data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
        >
          {option.icon}
          <span className="truncate">{option.label}</span>
        </RadioPrimitive.Root>
      ))}
    </RadioGroupPrimitive>
  )
}

export { SegmentedControl, type SegmentedOption }
