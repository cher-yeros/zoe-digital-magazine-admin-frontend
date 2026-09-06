import { Outlet } from "react-router";

const BlankLayout = () => {
  return (
    <div className="h-svh overflow-y-auto">
      <Outlet />
    </div>
  );
};

export default BlankLayout;
