"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/lib/utils"

function Tooltip({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root {...props} />
}

function TooltipTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger {...props} />
}

function TooltipContent({ className, align = "center", side = "top", sideOffset = 6, ...props }: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        side={side}
        sideOffset={sideOffset}
        className={cn(
          "bg-white text-black dark:bg-popover dark:text-popover-foreground rounded-md px-2 py-1 text-sm shadow-md z-50",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

function TooltipArrow(props: React.ComponentProps<typeof PopoverPrimitive.Arrow>) {
  return <PopoverPrimitive.Arrow className={cn("fill-current text-inherit", props.className)} {...props} />
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipArrow }
