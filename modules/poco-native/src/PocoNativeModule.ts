import { requireNativeModule } from "expo";

import type { PocoNativeModule } from "./PocoNativeModule.types";

const PocoNative = requireNativeModule<PocoNativeModule>("PocoNative");

export default PocoNative;
