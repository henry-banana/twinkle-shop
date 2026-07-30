import {
  cartIdentity,
  emptyCart,
  type CartItem,
  type CartState,
} from "./schema";

export type CartAction =
  | { type: "hydrate"; state: CartState }
  | { type: "add"; item: CartItem }
  | { type: "setQuantity"; identity: string; quantity: number }
  | { type: "remove"; identity: string }
  | { type: "clear" };

export function reduceCart(state: CartState, action: CartAction): CartState {
  if (action.type === "hydrate") return action.state;
  if (action.type === "clear") return emptyCart;
  if (action.type === "remove")
    return {
      ...state,
      items: state.items.filter(
        (item) => cartIdentity(item) !== action.identity,
      ),
    };
  if (action.type === "setQuantity")
    return {
      ...state,
      items: state.items.flatMap((item) => {
        if (cartIdentity(item) !== action.identity) return [item];
        if (action.quantity <= 0) return [];
        return [
          { ...item, quantity: Math.min(action.quantity, item.maxQuantity) },
        ];
      }),
    };
  const identity = cartIdentity(action.item);
  const existing = state.items.find((item) => cartIdentity(item) === identity);
  if (!existing)
    return {
      ...state,
      items: [
        ...state.items,
        {
          ...action.item,
          quantity: Math.min(action.item.quantity, action.item.maxQuantity),
        },
      ],
    };
  return {
    ...state,
    items: state.items.map((item) =>
      cartIdentity(item) === identity
        ? {
            ...item,
            quantity: Math.min(
              item.quantity + action.item.quantity,
              item.maxQuantity,
            ),
            display: action.item.display,
          }
        : item,
    ),
  };
}
