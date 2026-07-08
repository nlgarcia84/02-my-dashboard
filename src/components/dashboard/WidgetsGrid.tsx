"use client";

import { useAppSelector } from "@/store/hooks";
import { IoCartOutline } from "react-icons/io5";
import { SimpleWidget } from "./SimpleWidget";

export const WidgetsGrid = () => {
  const count = useAppSelector((state) => state.counter.count);

  return (
    <div className="flex flex-wrap p-2 items-center justify-center">
      <SimpleWidget
        subTitle="Subtitles"
        title={`${count}`}
        label="Counter"
        icon={<IoCartOutline size={70} className="text-blue-600" />}
        href="/dashboard/counter"
      />
    </div>
  );
};
