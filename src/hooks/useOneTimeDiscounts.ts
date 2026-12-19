import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import {
  ONE_TIME_DISCOUNTS_QUERY_KEY,
  disableOneTimeDiscount,
  emailOneTimeDiscount,
  generateOneTimeDiscount,
  getOneTimeDiscount,
  getOneTimeDiscounts,
  oneTimeDiscountQueryKey,
} from "@/lib/api/oneTimeDiscounts";
import type { GenerateOneTimeDiscountPayload, OneTimeDiscountListParams } from "@/types/discount";

export function useOneTimeDiscounts(params: OneTimeDiscountListParams) {
  return useQuery({
    queryKey: [...ONE_TIME_DISCOUNTS_QUERY_KEY, "list", params],
    queryFn: () => getOneTimeDiscounts(params),
    placeholderData: keepPreviousData,
  });
}

export function useOneTimeDiscount(id: string | null) {
  return useQuery({
    queryKey: oneTimeDiscountQueryKey(id ?? ""),
    queryFn: () => getOneTimeDiscount(id!),
    enabled: Boolean(id),
  });
}

/** Shared refresh and error toast for the write actions below. */
function useOneTimeMutationKit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ONE_TIME_DISCOUNTS_QUERY_KEY });
  const onError = (title: string) => (err: Error) => toast({ title, description: err.message, tone: "danger" });
  return { refresh, onError, toast };
}

export function useGenerateOneTimeDiscount() {
  const { refresh, onError } = useOneTimeMutationKit();
  return useMutation({
    mutationFn: (payload: GenerateOneTimeDiscountPayload) => generateOneTimeDiscount(payload),
    onSuccess: refresh,
    onError: onError("Couldn't generate a code"),
  });
}

export function useEmailOneTimeDiscount() {
  const { refresh, onError, toast } = useOneTimeMutationKit();
  return useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) => emailOneTimeDiscount(id, email),
    onSuccess: (_res, { email }) => {
      refresh();
      toast({ title: "Discount code emailed", description: `Sent to ${email}.`, tone: "success" });
    },
    onError: onError("Couldn't send the email"),
  });
}

export function useDisableOneTimeDiscount() {
  const { refresh, onError, toast } = useOneTimeMutationKit();
  return useMutation({
    mutationFn: (id: string) => disableOneTimeDiscount(id),
    onSuccess: (res) => {
      refresh();
      toast({ title: `${res.data.code} disabled`, tone: "success" });
    },
    onError: onError("Couldn't disable the code"),
  });
}
