"use client";

import {
  addOne,
  initCounterState,
  substractOne,
} from "@/store/counter/counterSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";

interface CardCounterProps {
  value?: number;
}

export interface CounterResponse {
  method: string;
  count: number;
}
const getApiCounter = async (): Promise<CounterResponse> => {
  const data = (await fetch("/api/counter").then((res) =>
    res.json(),
  )) as CounterResponse;

  return data;
};

export const CardCounter = ({ value = 0 }: CardCounterProps) => {
  const count = useAppSelector((state) => state.counter.count);

  const dispatch = useAppDispatch();

  useEffect(() => {
    getApiCounter().then(({ count }) => dispatch(initCounterState(count)));
  }, [dispatch]);

  return (
    <>
      <span className="text-9xl">{count}</span>

      <div className="flex">
        <button
          onClick={() => dispatch(addOne())}
          className="flex items-center justify-center p-2 rounded-xl bg-gray-900 text-white hover:bg-gray-600 transition-all w-25 mr-2"
        >
          +1
        </button>
        <button
          onClick={() => dispatch(substractOne())}
          className="flex items-center justify-center p-2 rounded-xl bg-gray-900 text-white hover:bg-gray-600 transition-all w-25 mr-2"
        >
          -1
        </button>
      </div>
    </>
  );
};
