// import { skipToken } from "@/redux";
// import { useGetFixturesQuery } from "@/redux/api/api";
// import { dimension } from "@/theme/dimension";
// import { FontSize } from "@/theme/font/size";
// import { motion } from "@/theme/motion";
// import { useUserProfileUid } from "@/utils/useUserProfile";
// import { useCallback, useState } from "react";
// import { StyleProp, View, ViewStyle } from "react-native";
// import { Gesture, GestureDetector } from "react-native-gesture-handler";
// import Animated, { clamp, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
// import { StyleSheet } from "react-native-unistyles";
// import { Row } from "../Row";
// import { Text } from "../text/Text";
// import { Arrows } from "./Arrows";
// import { Fixture } from "./Fixture";

// const list = {
//   width: dimension.page.width,
//   titleOffset: dimension.core[250],
//   titleSize: 6 as FontSize,
//   scrollBuffer: dimension.fixtures.paddingHorizontal,
//   scrollThreshold: 5, // Allows vertical gestures to pass through;
// } as const;
// //
// interface MatchdayOverviewProps {
//   style?: StyleProp<ViewStyle>;
//   updateOffset: (count: number) => void;
// }

// export const MatchdayOverview = ({ style, updateOffset }: MatchdayOverviewProps) => {
//   const [currentMatchdayNumber, setCurrentMatchdayNumber] = useState(0);
//   const translateX = useSharedValue(0);
//   const currentMatchday = useSharedValue(0);
//   const profileUid = useUserProfileUid();
//   const { data: { matchdays: fixtures = [] } = {} } = useGetFixturesQuery(profileUid ?? skipToken);
//   const numberOfMatchdays = fixtures?.length ?? 0;

//   const hasEarlierMatchdays = currentMatchdayNumber > 0;
//   const hasLaterMatchdays = currentMatchdayNumber < numberOfMatchdays - 1;

//   const checkIsOutOfBounds = (matchdayNumber: number) => {
//     "worklet";
//     return matchdayNumber < 0 || matchdayNumber > numberOfMatchdays - 1;
//   };

//   const updateMatchdayNumber = useCallback(
//     (newMatchdayNumber: number) => {
//       if (!fixtures) return;

//       updateOffset(fixtures[newMatchdayNumber][1].length);

//       const oldMatchdayLength = fixtures[currentMatchday.value][1].length;
//       const newMatchdayLength = fixtures[newMatchdayNumber][1].length;

//       const delay = newMatchdayLength > oldMatchdayLength ? motion.duration.fixtures.arrowPressDelay : 0;

//       setTimeout(() => {
//         translateX.value = withTiming(-newMatchdayNumber * list.width, {
//           duration: motion.duration.fixtures.slide,
//           easing: motion.easing.fixtures.slide,
//         });
//         currentMatchday.value = newMatchdayNumber;
//         setCurrentMatchdayNumber(newMatchdayNumber);
//       }, delay);
//     },
//     [updateOffset, numberOfMatchdays],
//   );

//   const handlePressLeft = () => {
//     if (!hasEarlierMatchdays) return;

//     updateMatchdayNumber(currentMatchdayNumber - 1);
//   };

//   const handlePressRight = () => {
//     if (!hasLaterMatchdays) return;

//     updateMatchdayNumber(currentMatchdayNumber + 1);
//   };

//   const animatedStyle = useAnimatedStyle(() => ({
//     transform: [{ translateX: translateX.value }],
//   }));

//   // const animatedTitleStyle = useCallback(
//   //   (index: number) => {
//   //     if (currentMatchdayNumber > index) return { opacity: 0, translateX: -list.titleOffset };
//   //     if (currentMatchdayNumber < index) return { opacity: 0, translateX: list.titleOffset };
//   //     return { opacity: 1, translateX: 0 };
//   //   },
//   //   [currentMatchdayNumber],
//   // );

//   const dragGesture = Gesture.Pan()
//     .minDistance(list.scrollThreshold)
//     .failOffsetY([-list.scrollThreshold, list.scrollThreshold])
//     .onChange((e) => {
//       const prevValue = -currentMatchday.value * list.width;
//       const newValue = prevValue + e.translationX;

//       if (!fixtures) return;

//       const currentMatchdayLength = fixtures[currentMatchday.value][1].length;

//       if (newValue > list.scrollBuffer || newValue + list.scrollBuffer < -(numberOfMatchdays - 1) * list.width) {
//         return;
//       }

//       if (e.translationX > list.scrollBuffer * 2 || e.translationX < -list.scrollBuffer * 2) {
//         const modifier = e.translationX > 0 ? -1 : 1;
//         const newMatchdayNumber = currentMatchday.value + modifier;

//         /* Prevent out of bounds */
//         if (checkIsOutOfBounds(newMatchdayNumber)) return;

//         const newMatchdayLength = fixtures[newMatchdayNumber][1].length;

//         /* Update offset if new matchday has more fixtures */
//         if (newMatchdayLength > currentMatchdayLength) {
//           runOnJS(updateOffset)(newMatchdayLength);
//         }
//       }

//       translateX.value = newValue;
//     })
//     .onEnd((e) => {
//       const newMatchdayNumber = Math.round(translateX.value / list.width + clamp(e.velocityX / 3000, -0.5, 0.5));
//       const isOutOfBounds = checkIsOutOfBounds(-newMatchdayNumber);

//       const newValue = list.width * (isOutOfBounds ? currentMatchday.value : newMatchdayNumber);

//       translateX.value = withTiming(newValue, {
//         duration: motion.duration.fixtures.slide,
//         easing: motion.easing.fixtures.slide,
//       });

//       if (isOutOfBounds) return;

//       currentMatchday.value = -newMatchdayNumber;
//       runOnJS(updateMatchdayNumber)(-newMatchdayNumber);
//     });

//   if (!fixtures) return null;

//   return (
//     <>
//       <Row style={styles.titleContainer}>
//         {/* {fixtures.map((matchday, index) => (
//           <Title
//             key={`matchday-title-${index}`}
//             date={matchday.date}
//             frame={currentMatchdayNumber === index ? "current" : currentMatchdayNumber > index ? "before" : "after"}
//           />
//         ))} */}
//         <Text variant="h3" style={styles.title} size={list.titleSize} color="onInverse">
//           {fixtures?.[currentMatchdayNumber][0]}
//         </Text>

//         <Arrows
//           leftProps={{
//             onPress: handlePressLeft,
//             disabled: !hasEarlierMatchdays,
//           }}
//           rightProps={{
//             onPress: handlePressRight,
//             disabled: !hasLaterMatchdays,
//           }}
//         />
//       </Row>

//       <GestureDetector gesture={dragGesture}>
//         <View style={styles.container}>
//           <Animated.View style={[styles.list(numberOfMatchdays), animatedStyle]}>
//             {fixtures.map(([key, matchday]) => (
//               <View key={`matchday-${key}`} style={[styles.matchdayContainer, style]}>
//                 <View style={styles.matchday}>
//                   {matchday.map((fixture) => (
//                     <Fixture key={fixture.id} data={fixture} isOverview />
//                   ))}
//                 </View>
//               </View>
//             ))}
//             {/* <View style={styles.textureContainer} mixBlendMode="screen">
//               <Image
//                 resizeMode="repeat"
//                 style={styles.texture}
//                 source={{ uri: "https://www.transparenttextures.com/patterns/diagonal-noise.png" }}
//               />
//             </View> */}
//           </Animated.View>
//         </View>
//       </GestureDetector>
//     </>
//   );
// };

// const styles = StyleSheet.create((theme) => ({
//   titleContainer: {
//     paddingHorizontal: theme.spacing.section.paddingHorizontal + theme.dimension.fixtures.paddingHorizontal,
//     paddingBottom: theme.spacing.typography.headingMarginBottom,
//     // height: theme.font.size[list.titleSize] * theme.font.lineHeight.heading,
//     position: "relative",
//     boxSizing: "content-box",
//   },
//   title: {
//     marginBottom: 0,
//     width: "auto",
//   },
//   container: {
//     position: "relative",
//   },
//   filler: {
//     width: list.width,
//   },
//   list: (fixturesLength: number) => ({
//     flexDirection: "row",
//     width: list.width * fixturesLength,
//     position: "absolute",
//   }),
//   matchdayContainer: {
//     // position: "absolute",
//     // left: 0,
//     // top: 0,
//     paddingHorizontal: theme.spacing.page.horizontal,
//     width: list.width,
//   },
//   matchday: {
//     boxShadow: theme.shadow.xlarge,
//     borderRadius: theme.dimension.borderRadius.small,
//     overflow: "hidden",
//   },
//   textureContainer: {
//     ...StyleSheet.absoluteFillObject,
//     left: theme.spacing.page.horizontal,
//     width: theme.dimension.page.width - theme.spacing.page.horizontal * 2,
//     // right: "auto",
//     opacity: 1,
//   },
//   texture: {
//     ...StyleSheet.absoluteFillObject,
//     opacity: 0.3,
//   },
// }));
