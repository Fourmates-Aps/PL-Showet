import { usePodcastRouteParams } from "@/utils/usePodcastRouteParams";
import { StyleSheet } from "react-native-unistyles";

export default function PodcastEpisodeScreen() {
  const { season, episode } = usePodcastRouteParams();

  // return (
  //   <ParallaxScrollView image={data[0].image} title={data[0].title}>
  //     {/* <View>
  //       <EpisodeImage style={styles.image} image={data[0].image} />
  //     </View> */}
  //     <Content style={{ marginTop: 25 }}>
  //       <Text>{data[0].description}</Text>
  //       <Text>{data[0].description}</Text>
  //       <Text>{data[0].description}</Text>
  //     </Content>
  //   </ParallaxScrollView>
  // );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    // height: Dimensions.get("screen").width / (2),
  },
  image: {
    width: theme.dimension.page.width,
    height: theme.dimension.page.width,
    // aspectRatio: theme.dimension.aspectRatio.horizontalCard,
  },
}));
