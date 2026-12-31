#ifndef STARBOARD_ANDROID_SHARED_TUBERUSH_PLAYER_MODE_H_
#define STARBOARD_ANDROID_SHARED_TUBERUSH_PLAYER_MODE_H_

#include <atomic>

namespace starboard {

// Cobalt on Android TV runs the settings service and player in one process.
// No override until the TV client restores an explicit viewer preference.
enum class TubeRushPlayerMode { kDefault, kStandard, kMedia3 };
inline std::atomic<TubeRushPlayerMode> g_tube_rush_player_mode{
    TubeRushPlayerMode::kDefault};

}  // namespace starboard

#endif  // STARBOARD_ANDROID_SHARED_TUBERUSH_PLAYER_MODE_H_
